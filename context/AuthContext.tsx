import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { auth, db, storage } from '@/firebase';
import { useTheme } from './ThemeContext';
import firebase from 'firebase/compat/app';
import type { User, Post, Comment, Reaction, NotificationType } from '../types';
import { UNIVERSITY_DETAILS, UNIVERSITY_LOGOS } from '../constants';

type QuerySnapshot = firebase.firestore.QuerySnapshot;
type Timestamp = firebase.firestore.Timestamp;
type AuthUser = firebase.User;

const compressImage = (file: File, options: { maxWidth: number; maxHeight: number; quality: number }): Promise<File> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onerror = reject;
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                let { width, height } = img;
                if (width > height) {
                    if (width > options.maxWidth) { height = Math.round((height * options.maxWidth) / width); width = options.maxWidth; }
                } else {
                    if (height > options.maxHeight) { width = Math.round((width * options.maxHeight) / height); height = options.maxHeight; }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error('Could not get canvas context.'));
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                    (blob) => {
                        if (!blob) return reject(new Error('Canvas to Blob conversion failed.'));
                        const compressedFile = new File([blob], file.name.split('.').slice(0, -1).join('.') + '.jpeg', { type: 'image/jpeg', lastModified: Date.now() });
                        resolve(compressedFile);
                    }, 'image/jpeg', options.quality
                );
            };
            img.src = e.target?.result as string;
        };
    });
};

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  error: Error | null;
  login: (email: string, pass:string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  register: (userData: Omit<User, 'uid' | 'email'>, email: string, pass: string, photoFile?: File) => Promise<void>;
  updateUser: (uid: string, dataToUpdate: Partial<User>, photoFile?: File) => Promise<void>;
  changePassword: (newPass: string) => Promise<void>;
  getAllUsers: () => Promise<User[]>;
  deleteUser: (uid: string) => Promise<void>;
  getPosts: () => Promise<Post[]>;
  createPost: (content: string, imageFile?: File) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  addComment: (postId: string, content: string) => Promise<Comment>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
  toggleReaction: (postId: string, emoji: string) => Promise<void>;
  createNotification: (message: string, type: NotificationType) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  universities: any[];
  universityDetails: Record<string, { domain: string; campuses: string[] }>;
  universityLogos: Record<string, string>;
  addUniversity: (name: string, domain: string, campuses: string[], logoFile?: File, city?: string, state?: string) => Promise<void>;
  updateUniversity: (oldName: string, name: string, domain: string, campuses: string[], logoFile?: File, logoUrl?: string, city?: string, state?: string) => Promise<void>;
  deleteUniversity: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isInitialSnapshot = useRef(true);
  const { setCurrentThemeById, resetToDefaultTheme } = useTheme();

  const [universities, setUniversities] = useState<any[]>([]);

  useEffect(() => {
    const unsub = db.collection('universities').onSnapshot(async (snapshot) => {
      if (snapshot.empty) {
        // Seed initial universities from constants
        const seedPromises = Object.entries(UNIVERSITY_DETAILS).map(async ([name, details]) => {
          const logo = UNIVERSITY_LOGOS[name as any] || '/logos/default.svg';
          await db.collection('universities').doc(name).set({
            name,
            domain: details.domain,
            campuses: details.campuses,
            logo,
            city: 'São Paulo',
            state: 'SP',
          });
        });
        await Promise.all(seedPromises);
      } else {
        const list = snapshot.docs.map(doc => {
          const data = { id: doc.id, ...doc.data() } as any;
          if (data.name === 'Uniasselvi') {
            const staticCampuses = UNIVERSITY_DETAILS['Uniasselvi'].campuses;
            const currentCampuses: string[] = Array.isArray(data.campuses) ? data.campuses : [];
            const missingCampuses = staticCampuses.filter(c => !currentCampuses.includes(c));
            if (missingCampuses.length > 0) {
              const updatedCampuses = [...missingCampuses, ...currentCampuses];
              data.campuses = updatedCampuses;
              if (auth.currentUser) {
                db.collection('universities').doc(doc.id).update({ campuses: updatedCampuses }).catch(() => {});
              }
            }
          }
          return data;
        });
        const existingNames = new Set(list.map(u => u.name));
        const missingStatic = Object.entries(UNIVERSITY_DETAILS)
          .filter(([name]) => !existingNames.has(name))
          .map(([name, details]) => ({
            id: name,
            name,
            domain: details.domain,
            campuses: details.campuses,
            logo: UNIVERSITY_LOGOS[name as any] || '/logos/default.svg',
            city: 'São Paulo',
            state: 'SP',
          }));

        if (missingStatic.length > 0 && auth.currentUser) {
          missingStatic.forEach(item => {
            db.collection('universities').doc(item.name).set({
              name: item.name,
              domain: item.domain,
              campuses: item.campuses,
              logo: item.logo,
              city: item.city,
              state: item.state,
            }).catch(() => {});
          });
        }

        const merged = [...list, ...missingStatic].sort((a, b) =>
          String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR')
        );
        setUniversities(merged);
      }
    });
    return () => unsub();
  }, []);

  const universityDetails = React.useMemo(() => {
    const details: Record<string, { domain: string; campuses: string[] }> = {};
    universities.forEach(u => {
      details[u.name] = {
        domain: u.domain || 'university.edu.br',
        campuses: u.campuses || []
      };
    });
    return details;
  }, [universities]);

  const universityLogos = React.useMemo(() => {
    const logos: Record<string, string> = {};
    universities.forEach(u => {
      logos[u.name] = u.logo || '/logos/default.svg';
    });
    return logos;
  }, [universities]);

  const addUniversity = async (name: string, domain: string, campuses: string[], logoFile?: File, city?: string, state?: string) => {
    let logoUrl = '/logos/default.svg';
    if (logoFile) {
      const compressed = await compressImage(logoFile, { maxWidth: 500, maxHeight: 500, quality: 0.8 });
      const ref = storage.ref(`university-logos/${name.replace(/\s+/g, '-').toLowerCase()}/logo`);
      await ref.put(compressed);
      logoUrl = await ref.getDownloadURL();
    }
    await db.collection('universities').doc(name).set({
      name,
      domain,
      campuses,
      logo: logoUrl,
      city: city || '',
      state: state || '',
    });
  };

  const updateUniversity = async (oldName: string, name: string, domain: string, campuses: string[], logoFile?: File, logoUrl?: string, city?: string, state?: string) => {
    let finalLogoUrl = logoUrl || '/logos/default.svg';
    if (logoFile) {
      const compressed = await compressImage(logoFile, { maxWidth: 500, maxHeight: 500, quality: 0.8 });
      const ref = storage.ref(`university-logos/${name.replace(/\s+/g, '-').toLowerCase()}/logo`);
      await ref.put(compressed);
      finalLogoUrl = await ref.getDownloadURL();
    }
    
    // If the name changed, we must delete the old document in Firestore and create the new one
    if (oldName !== name) {
      await db.collection('universities').doc(oldName).delete();
    }
    
    await db.collection('universities').doc(name).set({
      name,
      domain,
      campuses,
      logo: finalLogoUrl,
      city: city || '',
      state: state || '',
    });
  };

  const deleteUniversity = async (name: string) => {
    await db.collection('universities').doc(name).delete();
  };

  const ensureProfileExists = async (authUser: AuthUser) => {
    if (!authUser) return;
    const userDocRef = db.collection('profiles').doc(authUser.uid);
    const userDoc = await userDocRef.get();
    if (!userDoc.exists) {
      const fullName = authUser.displayName || authUser.email?.split('@')[0] || "Aluno Google";
      const email = authUser.email || "";
      const institutionalLogin = fullName
        .trim()
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '.');
      const randomPart = Math.floor(10000000 + Math.random() * 90000000).toString();
      const digit = Math.floor(Math.random() * 10);
      const rgm = `${randomPart}-${digit}`;
      const today = new Date();
      const futureDate = new Date();
      futureDate.setFullYear(today.getFullYear() + 1);
      const month = (futureDate.getMonth() + 1).toString().padStart(2, '0');
      const year = futureDate.getFullYear();
      const validity = `${month}/${year}`;
      const defaultProfile = {
        fullName,
        email,
        institutionalLogin,
        rgm,
        university: "São Judas" as const,
        course: "Ciência da Computação",
        campus: "Mooca",
        validity,
        photo: authUser.photoURL || null,
        status: 'pending' as const,
        isAdmin: false,
        theme: 'saojudas',
        themeSource: 'auto' as const,
        createdAt: new Date().toISOString(),
        lastAccess: new Date().toISOString(),
        accessCount: 1,
        gender: 'outro' as const,
      };
      await userDocRef.set(defaultProfile);
    }
  };

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const handleAuthError = (err: unknown) => {
      console.error("Auth listener error:", err);
      setError(err instanceof Error ? err : new Error(String(err)));
      setUser(null);
      resetToDefaultTheme();
      setLoading(false);
    };

    try {
      unsubscribe = auth.onAuthStateChanged(
        async (authUser) => {
          try {
            if (authUser) {
              const userDocRef = db.collection('profiles').doc(authUser.uid);
              const userDoc = await userDocRef.get();

              if (userDoc.exists) {
                setError(null);
                const userData = { uid: userDoc.id, ...(userDoc.data() as object) } as User;
                setUser(userData);
                if (userData.theme) {
                  setCurrentThemeById(userData.theme);
                } else {
                  resetToDefaultTheme();
                }
                const sessionLoggedKey = `session_logged_${authUser.uid}`;
                try {
                  if (!sessionStorage.getItem(sessionLoggedKey)) {
                    sessionStorage.setItem(sessionLoggedKey, 'true');
                    userDocRef.update({
                      lastAccess: new Date().toISOString(),
                      accessCount: firebase.firestore.FieldValue.increment(1)
                    }).catch(err => console.error("Error updating access logs:", err));
                  }
                } catch (err) {
                  console.warn("Session storage unavailable or blocked:", err);
                }
              } else {
                await ensureProfileExists(authUser);
                const refreshedDoc = await userDocRef.get();
                if (refreshedDoc.exists) {
                  setError(null);
                  const userData = { uid: refreshedDoc.id, ...(refreshedDoc.data() as object) } as User;
                  setUser(userData);
                  setCurrentThemeById('saojudas');
                } else {
                  setError(null);
                  setUser(null);
                  resetToDefaultTheme();
                }
              }
            } else {
              setError(null);
              setUser(null);
              resetToDefaultTheme();
            }
          } catch (err) {
            console.error("Auth state change error:", err);
            setError(err instanceof Error ? err : new Error(String(err)));
            setUser(null);
            resetToDefaultTheme();
          } finally {
            setLoading(false);
          }
        },
        handleAuthError
      );
    } catch (err) {
      console.error("Auth listener registration error:", err);
      setError(err instanceof Error ? err : new Error(String(err)));
      setLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [setCurrentThemeById, resetToDefaultTheme]);

  useEffect(() => {
    let isActive = true;
    const handleRedirect = async () => {
      try {
        const result = await auth.getRedirectResult();
        if (!isActive) return;
        const authUser = result.user;
        if (authUser) {
          await ensureProfileExists(authUser);
        }
      } catch (err) {
        console.error("Erro no redirect do Google:", err);
      }
    };
    handleRedirect();
    return () => { isActive = false; };
  }, []);

  useEffect(() => {
      const hasNotificationSupport = typeof window !== 'undefined' && 'Notification' in window;

      if (hasNotificationSupport && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
      }

      const q = db.collection("profiles").where("status", "==", "pending");
      const unsubscribe = q.onSnapshot((snapshot: QuerySnapshot) => {
        if (isInitialSnapshot.current) {
          isInitialSnapshot.current = false;
          return;
        }

        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            const newUser = change.doc.data() as User;
            
            if (hasNotificationSupport && Notification.permission === 'granted') {
              new Notification("Nova solicitação de cadastro", {
                body: `${newUser.fullName} acabou de se cadastrar e aguarda aprovação.`,
                icon: newUser.photo || '/vite.svg',
              });
            }
          }
        });
      });

      return () => {
        unsubscribe();
        isInitialSnapshot.current = true;
      };
  }, [user]);

  const login = async (email: string, pass: string) => {
    await auth.signInWithEmailAndPassword(email, pass);
  };

  const loginWithGoogle = async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    const isCapacitor = typeof window !== 'undefined' && !!(window as any).Capacitor;

    if (isCapacitor) {
      try {
        const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
        const result = await FirebaseAuthentication.signInWithGoogle();
        if (result.credential?.idToken) {
          const credential = firebase.auth.GoogleAuthProvider.credential(result.credential.idToken);
          await auth.signInWithCredential(credential);
        } else {
          throw new Error("Não foi retornado o ID Token da autenticação nativa.");
        }
      } catch (err: any) {
        console.error("Erro no login nativo do Google:", err);
        let friendlyErr = err;
        const errMsg = String(err.message || err);
        
        // Handle native developer signature mismatch errors (code 10 or 12500)
        if (errMsg.includes('10') || errMsg.includes('12500') || errMsg.toLowerCase().includes('developer_error') || errMsg.toLowerCase().includes('developer error')) {
          friendlyErr = new Error("Configuração pendente no Firebase (SHA-1 / Google Play). Certifique-se de cadastrar a chave SHA-1 de produção no console do Firebase e colocar o arquivo google-services.json na pasta do projeto.");
          (friendlyErr as any).code = 'auth/capacitor-config-pending';
        } else if (errMsg.toLowerCase().includes('user canceled') || errMsg.toLowerCase().includes('cancelled') || errMsg.toLowerCase().includes('canceled') || errMsg.includes('12501')) {
          friendlyErr = new Error("A janela de login com o Google foi fechada.");
          (friendlyErr as any).code = 'auth/popup-closed-by-user';
        }
        throw friendlyErr;
      }
    } else {
      try {
        await auth.signInWithPopup(provider);
      } catch (err) {
        console.error("Google popup error:", err);
        if ((err as any)?.code === 'auth/popup-blocked') {
          await auth.signInWithRedirect(provider);
          return;
        }
        throw err;
      }
    }
  };

  const logout = async () => {
    await auth.signOut();
  };

  const register = async (userData: Omit<User, 'uid' | 'email'>, email: string, pass: string, photoFile?: File): Promise<void> => {
      const userCredential = await auth.createUserWithEmailAndPassword(email, pass);
      const authUser = userCredential.user;
      if (!authUser) throw new Error("User creation failed.");

      let photoURL: string | null = null;
      if (photoFile) {
          try {
              const compressedPhoto = await compressImage(photoFile, { maxWidth: 500, maxHeight: 500, quality: 0.6 });
              const photoRef = storage.ref(`profile-photos/${authUser.uid}/profile-photo`);
              const snapshot = await photoRef.put(compressedPhoto, { contentType: 'image/jpeg' });
              photoURL = await snapshot.ref.getDownloadURL();
          } catch (err) {
              console.error("Profile picture compression failed, uploading raw file instead:", err);
              const photoRef = storage.ref(`profile-photos/${authUser.uid}/profile-photo`);
              const snapshot = await photoRef.put(photoFile, { contentType: photoFile.type });
              photoURL = await snapshot.ref.getDownloadURL();
          }
      }

      const { photo, ...restOfUserData } = userData;

      const finalUserData: Partial<User> = {
          ...restOfUserData,
          email: authUser.email!,
          status: 'pending' as const,
          isAdmin: false,
          photo: photoURL,
          createdAt: new Date().toISOString(),
          lastAccess: new Date().toISOString(),
          accessCount: 1,
          gender: 'outro' as const,
      };
      
      await db.collection('profiles').doc(authUser.uid).set(finalUserData);
  };
  
  const updateUser = async (uid: string, dataToUpdate: Partial<User>, photoFile?: File) => {
      if (!uid) throw new Error("User UID is required to update.");

      const finalUpdateData = { ...dataToUpdate };
      
      // Remove uid from the update payload if it exists, as it's the doc key.
      delete finalUpdateData.uid;

      if (photoFile) {
          try {
              const compressedPhoto = await compressImage(photoFile, { maxWidth: 500, maxHeight: 500, quality: 0.6 });
              const photoRef = storage.ref(`profile-photos/${uid}/profile-photo`);
              const snapshot = await photoRef.put(compressedPhoto, { contentType: 'image/jpeg' });
              finalUpdateData.photo = await snapshot.ref.getDownloadURL();
          } catch (err) {
              console.error("Profile picture update compression failed, uploading raw instead:", err);
              const photoRef = storage.ref(`profile-photos/${uid}/profile-photo`);
              const snapshot = await photoRef.put(photoFile, { contentType: photoFile.type });
              finalUpdateData.photo = await snapshot.ref.getDownloadURL();
          }
      }
      
      const userDocRef = db.collection('profiles').doc(uid);
      await userDocRef.update(finalUpdateData);

      if (user?.uid === uid) {
          const updatedUserDoc = await userDocRef.get();
          if (updatedUserDoc.exists) {
              const updatedUserData = { uid: updatedUserDoc.id, ...updatedUserDoc.data() } as User;
              setUser(updatedUserData);
              if (updatedUserData.theme) {
                setCurrentThemeById(updatedUserData.theme);
              }
          }
      }
  };

  const changePassword = async (newPass: string) => {
    const authUser = auth.currentUser;
    if (!authUser) throw new Error("User not authenticated.");
    await authUser.updatePassword(newPass);
  };

  const getAllUsers = async (): Promise<User[]> => {
      const usersCol = db.collection('profiles');
      const userSnapshot = await usersCol.get();
      return userSnapshot.docs.map(doc => ({ uid: doc.id, ...(doc.data() as object) } as User));
  };
  
  const deleteUser = async (uid: string) => {
      await db.collection('profiles').doc(uid).delete();
  };

  const getPosts = async (): Promise<Post[]> => {
      const postsQuery = db.collection('posts').orderBy('created_at', 'desc');
      const postSnapshots = await postsQuery.get();
      
      const posts: Post[] = [];
      for (const postDoc of postSnapshots.docs) {
        const postData = postDoc.data() as { author_uid: string; created_at: Timestamp; [key: string]: any };
        const authorDoc = await db.collection('profiles').doc(postData.author_uid).get();
        const authorData = authorDoc.exists ? authorDoc.data() as Pick<User, 'fullName' | 'photo'> : { fullName: 'Usuário Deletado', photo: null };

        const commentsQuery = db.collection(`posts/${postDoc.id}/comments`).orderBy('created_at', 'asc');
        const commentsSnapshot = await commentsQuery.get();
        const comments: Comment[] = [];
        for(const commentDoc of commentsSnapshot.docs) {
            const commentData = commentDoc.data() as { author_uid: string; [key: string]: any };
            const commentAuthorDoc = await db.collection('profiles').doc(commentData.author_uid).get();
            const commentAuthorData = commentAuthorDoc.exists ? commentAuthorDoc.data() as Pick<User, 'fullName' | 'photo'> : { fullName: 'Usuário Deletado', photo: null };
            comments.push({
                id: commentDoc.id,
                ...(commentData as object),
                author: { fullName: commentAuthorData.fullName, photo: commentAuthorData.photo }
            } as Comment);
        }

        const reactionsSnapshot = await db.collection(`posts/${postDoc.id}/reactions`).get();
        const reactions = reactionsSnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) } as Reaction));

        posts.push({
          id: postDoc.id,
          ...(postData as object),
          created_at: (postData.created_at as Timestamp).toDate().toISOString(),
          author: { fullName: authorData.fullName, photo: authorData.photo },
          comments,
          reactions
        } as Post);
      }
      return posts;
  };

  const createPost = async (content: string, imageFile?: File): Promise<void> => {
    if (!user) throw new Error("User not authenticated");
    let image_url: string | null = null;
    if (imageFile) {
      try {
        const compressedPostImg = await compressImage(imageFile, { maxWidth: 800, maxHeight: 800, quality: 0.6 });
        const imageRef = storage.ref(`posts/${Date.now()}_${imageFile.name.split('.').slice(0, -1).join('.')}.jpeg`);
        const snapshot = await imageRef.put(compressedPostImg, { contentType: 'image/jpeg' });
        image_url = await snapshot.ref.getDownloadURL();
      } catch (err) {
        console.error("Post image compression failed, uploading raw instead:", err);
        const imageRef = storage.ref(`posts/${Date.now()}_${imageFile.name}`);
        const snapshot = await imageRef.put(imageFile, { contentType: imageFile.type });
        image_url = await snapshot.ref.getDownloadURL();
      }
    }
    
    await db.collection('posts').add({
      author_uid: user.uid,
      content,
      image_url,
      created_at: firebase.firestore.FieldValue.serverTimestamp()
    });
  };

  const deletePost = async (postId: string): Promise<void> => {
      const postDocRef = db.collection('posts').doc(postId);
      const postDoc = await postDocRef.get();
      if (!postDoc.exists) return;

      const imageUrl = (postDoc.data() as { image_url?: string | null }).image_url;
      if (imageUrl) {
          try {
              const imageRef = storage.refFromURL(imageUrl);
              await imageRef.delete();
          } catch (error) {
              console.error("Error deleting post image:", error);
          }
      }

      const batch = db.batch();
      const commentsRef = db.collection(`posts/${postId}/comments`);
      const reactionsRef = db.collection(`posts/${postId}/reactions`);
      
      const commentsSnapshot = await commentsRef.get();
      commentsSnapshot.forEach(doc => batch.delete(doc.ref));

      const reactionsSnapshot = await reactionsRef.get();
      reactionsSnapshot.forEach(doc => batch.delete(doc.ref));
      
      await batch.commit();

      await postDocRef.delete();
  };
  
  const addComment = async (postId: string, content: string): Promise<Comment> => {
      if (!user) throw new Error("User not authenticated");
      const commentData = {
          post_id: postId,
          author_uid: user.uid,
          content,
          created_at: firebase.firestore.FieldValue.serverTimestamp(),
      };
      const docRef = await db.collection(`posts/${postId}/comments`).add(commentData);
      
      return {
          id: docRef.id,
          ...commentData,
          created_at: new Date().toISOString(),
          author: { fullName: user.fullName, photo: user.photo },
      } as Comment;
  };
  
  const deleteComment = async (postId: string, commentId: string): Promise<void> => {
      await db.collection(`posts/${postId}/comments`).doc(commentId).delete();
  };
  
  const toggleReaction = async (postId: string, emoji: string): Promise<void> => {
      if (!user) throw new Error("User not authenticated");
      const reactionRef = db.collection(`posts/${postId}/reactions`).doc(user.uid);
      const reactionDoc = await reactionRef.get();

      if (reactionDoc.exists && (reactionDoc.data() as { emoji: string }).emoji === emoji) {
          await reactionRef.delete();
      } else {
          await reactionRef.set({
              post_id: postId,
              user_uid: user.uid,
              emoji: emoji
          });
      }
  };

  const createNotification = async (message: string, type: NotificationType) => {
      const notificationsRef = db.collection('notifications');
      await notificationsRef.add({
          message,
          type,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          active: true,
      });
  };
  
  const deleteNotification = async (notificationId: string) => {
      await db.collection('notifications').doc(notificationId).delete();
  };

  const value = {
    isAuthenticated: !!user,
    user,
    loading,
    error,
    login,
    loginWithGoogle,
    logout,
    register,
    updateUser,
    changePassword,
    getAllUsers,
    deleteUser,
    getPosts,
    createPost,
    deletePost,
    addComment,
    deleteComment,
    toggleReaction,
    createNotification,
    deleteNotification,
    universities,
    universityDetails,
    universityLogos,
    addUniversity,
    updateUniversity,
    deleteUniversity,
  };
  
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
