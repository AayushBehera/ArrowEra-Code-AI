import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDocFromServer, setDoc, collection, getDocs } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection to Firestore server on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    console.log("Firebase Firestore connection verified successfully.");
  } catch (error) {
    if (error instanceof Error && (error.message.includes("the client is offline") || error.message.includes("permission-denied"))) {
      console.log("Firebase Firestore connection test result:", error.message);
    }
  }
}
testConnection();

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    await saveUserProfile(user);
    return user;
  } catch (error) {
    console.error("Google Sign In Error:", error);
    throw error;
  }
}

export async function signOutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Sign Out Error:", error);
    throw error;
  }
}

export async function saveUserProfile(user) {
  if (!user) return;
  const path = `users/${user.uid}`;
  try {
    await setDoc(doc(db, "users", user.uid), {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || "",
      photoUrl: user.photoURL || "",
      createdAt: new Date().toISOString(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncWorkspaceToFirestore(userId, workspaceId, workspaceData) {
  if (!userId || !workspaceId) return;
  const path = `users/${userId}/workspaces/${workspaceId}`;
  try {
    await setDoc(doc(db, `users/${userId}/workspaces`, workspaceId), {
      userId,
      name: workspaceData.name || workspaceId,
      description: workspaceData.description || "",
      createdAt: new Date().toISOString(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTaskToFirestore(userId, task) {
  if (!userId || !task) return;
  const path = `users/${userId}/agentTasks/${task.id}`;
  try {
    await setDoc(doc(db, `users/${userId}/agentTasks`, task.id), {
      userId,
      taskId: task.id,
      title: task.title || "",
      agent: task.agent || "Coder-V2",
      worktree: task.worktree || "",
      status: task.status || "RUNNING",
      mode: task.mode || "native",
      progress: task.progress || 0,
      createdAt: task.createdAt || new Date().toISOString(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { onAuthStateChanged };
