import * as admin from 'firebase-admin';
import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

admin.initializeApp();

const db = admin.firestore();
const bucket = admin.storage().bucket();

/**
 * Automatically remove the private Firebase Storage object when a user deletes
 * a savedPhotos document from Firestore, preventing orphaned files.
 */
export const onSavedPhotoDeleted = onDocumentDeleted(
  'savedPhotos/{photoId}',
  async (event) => {
    const data = event.data?.data();
    if (!data?.storagePath || typeof data.storagePath !== 'string') {
      return;
    }

    const expectedPrefix = `users/${data.ownerUid}/`;
    if (!data.storagePath.startsWith(expectedPrefix)) {
      logger.warn('Skipping deletion for unexpected storage path', {
        photoId: event.params.photoId,
        storagePath: data.storagePath,
      });
      return;
    }

    try {
      await bucket.file(data.storagePath).delete({ ignoreNotFound: true });
      logger.info('Deleted orphaned storage file', {
        photoId: event.params.photoId,
        storagePath: data.storagePath,
      });
    } catch (error) {
      logger.error('Failed to delete storage file', {
        photoId: event.params.photoId,
        error,
      });
    }
  }
);

/**
 * Callable function to securely migrate guest Firestore documents
 * to a newly signed-in Google account when automatic credential linking
 * encounters an existing account (`auth/credential-already-in-use`).
 */
export const migrateGuestData = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to migrate guest data.');
  }

  const targetUid = request.auth.uid;
  const { previousGuestUid } = request.data as { previousGuestUid?: string };

  if (!previousGuestUid || typeof previousGuestUid !== 'string' || previousGuestUid === targetUid) {
    throw new HttpsError('invalid-argument', 'A valid previousGuestUid is required.');
  }

  const batch = db.batch();
  let migratedSessions = 0;

  const sessionsSnap = await db
    .collection('gameSessions')
    .where('ownerUid', '==', previousGuestUid)
    .get();

  sessionsSnap.forEach((docSnap) => {
    batch.update(docSnap.ref, { ownerUid: targetUid });
    migratedSessions += 1;
  });

  if (migratedSessions > 0) {
    await batch.commit();
  }

  logger.info('Migrated guest sessions', { previousGuestUid, targetUid, migratedSessions });
  return { migratedSessions };
});

/**
 * Callable function to permanently delete a user's account data (Firestore docs + Storage files).
 */
export const deleteAccountData = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;

  // Delete all private storage files under users/{uid}/
  try {
    await bucket.deleteFiles({ prefix: `users/${uid}/` });
  } catch (error) {
    logger.warn('Storage cleanup warning during account deletion', { uid, error });
  }

  const batch = db.batch();

  const photosSnap = await db.collection('savedPhotos').where('ownerUid', '==', uid).get();
  photosSnap.forEach((docSnap) => batch.delete(docSnap.ref));

  const sessionsSnap = await db.collection('gameSessions').where('ownerUid', '==', uid).get();
  sessionsSnap.forEach((docSnap) => batch.delete(docSnap.ref));

  batch.delete(db.collection('userSettings').doc(uid));
  batch.delete(db.collection('users').doc(uid));

  await batch.commit();

  logger.info('Account data deleted', { uid });
  return { deleted: true };
});
