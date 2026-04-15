// --- Tailwind Configuration (Kept in JS for simplicity) ---
tailwind.config = {
    theme: {
        extend: {
            colors: {
                'primary-color': '#2563eb',
                'primary-dark': '#1d4ed8',  
                'cta-dark': '#111827', 
                'cta-dark-hover': '#1f2937',
            }
        }
    }
}

// --- Global State & Utility Functions ---
window.currentUserRole = 'guest';
window.currentUserName = '';
window.messageTimeout = null;
window.auth = null;
window.db = null;
window.userId = null;
window.appId = null;

function alertMessage(message) {
    const messageBox = document.getElementById('message-box');
    const messageContent = document.getElementById('message-content');
    if (window.messageTimeout) {
        clearTimeout(window.messageTimeout);
    }
    messageContent.textContent = message;
    messageBox.classList.remove('hidden', 'opacity-0');
    messageBox.classList.add('opacity-100');
    window.messageTimeout = setTimeout(() => {
        closeMessageBox();
    }, 4000);
}

function closeMessageBox() {
    const messageBox = document.getElementById('message-box');
    messageBox.classList.remove('opacity-100');
    messageBox.classList.add('opacity-0');
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 300);
}

// --- Auth Modal Functions (Keep as is) ---
function showAuthModal(view) {
    const modal = document.getElementById('auth-modal');
    modal.classList.remove('hidden', 'opacity-0');
    modal.classList.add('opacity-100');
    showAuthView(view);
}

function hideAuthModal() {
    const modal = document.getElementById('auth-modal');
    modal.classList.remove('opacity-100');
    modal.classList.add('opacity-0');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

function showAuthView(view) {
    document.querySelectorAll('.auth-view').forEach(v => v.classList.add('hidden'));
    const title = document.getElementById('modal-title');
    const subtitle = document.getElementById('modal-subtitle');
    
    if (view === 'login') {
        document.getElementById(`auth-view-login`).classList.remove('hidden');
        title.textContent = 'Welcome Back';
        subtitle.textContent = 'Sign in to your UniClubs account';
    } else {
        document.getElementById(`auth-view-register`).classList.remove('hidden');
        title.textContent = 'Join UniClubs';
        subtitle.textContent = 'Create your account to start exploring';
    }
    document.querySelectorAll('.auth-tab').forEach(tab => {
        if (tab.dataset.view === view) {
            tab.classList.add('active-link', 'text-primary-color');
            tab.classList.remove('text-gray-500');
        } else {
            tab.classList.remove('active-link', 'text-primary-color');
            tab.classList.add('text-gray-500');
        }
    });
}

function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    menu.classList.toggle('hidden');
}

function handleRegistration(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value.trim();
    const role = document.getElementById('register-role').value;
    if (!name || !email || !password) {
        alertMessage("Please fill in all fields."); return;
    }
    if (!role) {
        alertMessage("Please select your role."); return;
    }
    window.registerUser(name, email, password, role);
}

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();
    if (!email || !password) {
        alertMessage("Please enter both email and password."); return;
    }
    window.loginUser(email, password);
}

// --- UI/ROLE UPDATE & REDIRECTION (CRITICAL CHANGE) ---
window.updateUIBasedOnRole = function() {
    const authActions = document.getElementById('auth-actions');
    const userStatus = document.getElementById('user-status');
    const currentPath = window.location.pathname;

    // 1. Header Buttons & Status
    if (window.currentUserRole === 'guest' || !window.currentUserName || window.currentUserRole === 'anonymous') {
        userStatus.classList.add('hidden');
        authActions.innerHTML = `
            <button class="hidden md:inline-flex px-4 py-2 border border-gray-300 text-sm font-medium rounded-full text-gray-700 bg-white hover:bg-gray-100 transition duration-300" onclick="showAuthModal('login')"> Login </button>
            <button class="hidden md:inline-flex px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-md text-white bg-cta-dark hover:bg-cta-dark-hover transition duration-300" onclick="showAuthModal('register')"> Register </button>
        `;
        document.querySelector('#mobile-menu button.w-full').textContent = 'Login/Register';
    } else {
        userStatus.textContent = `Hello, ${window.currentUserName.split(' ')[0]} (${window.currentUserRole === 'organizer' ? 'Club Head' : 'Student'})`;
        userStatus.classList.remove('hidden');
        authActions.innerHTML = `
            <button class="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-md text-white bg-red-500 hover:bg-red-600 transition duration-300" onclick="window.logoutUser()"> Logout </button>
        `;
    }

    // 2. PAGE REDIRECTION LOGIC (The core of the multi-page structure)
    const isOrganizer = window.currentUserRole === 'organizer';
    const onOrganizerPage = currentPath.includes('organizer-dashboard.html');
    
    // Check if the user is on the wrong page after logging in
    if (window.currentUserRole !== 'guest') {
        if (isOrganizer && !onOrganizerPage) {
            // Organizer logged in but on the Student/Guest page -> REDIRECT to Dashboard
            window.alertMessage("Redirecting to Organizer Dashboard...");
            window.location.href = 'organizer-dashboard.html';
            return;
        }
        if (!isOrganizer && onOrganizerPage) {
            // Student logged in but on the Organizer page -> REDIRECT to Index
            window.alertMessage("Redirecting to Student Portal...");
            window.location.href = 'index.html';
            return;
        }
    } else {
        // Guest/Logged out user must not be on the organizer page
        if (onOrganizerPage) {
            window.location.href = 'index.html';
            return;
        }
    }
};

// --- Firebase Imports (Keep these at the top of the file) ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, signInWithCustomToken, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { setLogLevel } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Core Firebase Initialization and Auth ---
const initFirebase = async () => {
    try {
        setLogLevel('Debug');
        const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
        window.appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
        
        if (!firebaseConfig) {
            console.error("Firebase configuration is missing.");
            window.alertMessage("Error: Firebase configuration not found. Authentication will not work.");
            // If config is missing, ensure UI is updated as guest.
            window.updateUIBasedOnRole();
            return;
        }

        const app = initializeApp(firebaseConfig);
        window.db = getFirestore(app);
        window.auth = getAuth(app);

        if (initialAuthToken) {
            await signInWithCustomToken(window.auth, initialAuthToken);
        } else {
            await signInAnonymously(window.auth);
        }

        onAuthStateChanged(window.auth, async (user) => {
            if (user) {
                window.userId = user.uid;
                await fetchUserProfile(user);
            } else {
                // Logged out
                window.currentUserRole = 'guest';
                window.currentUserName = '';
                window.userId = null;
                window.updateUIBasedOnRole();
            }
        });
    } catch (error) {
        console.error("Firebase initialization failed:", error);
        window.alertMessage(`Fatal Error: Could not initialize app (${error.message})`);
    }
};

const getUserProfileDocRef = (uid) => {
    if (!window.db) throw new Error("Firestore not initialized.");
    return doc(window.db, "userProfiles", uid);
};

const saveUserProfile = async (uid, name, role) => {
    const profileData = { name, role, email: window.auth.currentUser.email, createdAt: new Date() };
    await setDoc(getUserProfileDocRef(uid), profileData);
    await updateProfile(window.auth.currentUser, { displayName: name });
    return profileData;
};

const fetchUserProfile = async (user) => {
    const docRef = getUserProfileDocRef(user.uid);
    onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists() && docSnap.data().role) {
            const profile = docSnap.data();
            window.currentUserRole = profile.role;
            window.currentUserName = profile.name || user.email;
            window.updateUIBasedOnRole();
        } else {
            if(user.email) {
                window.currentUserRole = 'participant';
                window.currentUserName = user.displayName || user.email;
            } else {
                window.currentUserRole = 'guest';
                window.currentUserName = 'Anonymous User';
            }
            window.updateUIBasedOnRole();
        }
    }, (error) => {
        console.error("Error fetching user profile:", error);
        window.alertMessage(`Error loading profile: ${error.message}`);
        window.currentUserRole = 'guest';
        window.currentUserName = 'Error User';
        window.updateUIBasedOnRole();
    });
};

// --- Exposed Auth Functions (MODIFIED FOR REDIRECTION) ---

// 1. REGISTER: Goes to Login Tab
window.registerUser = async (name, email, password, role) => {
    if (!window.auth) return;
    try {
        const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
        await saveUserProfile(userCredential.user.uid, name, role);

        window.alertMessage(`Success! Account created for ${name}. Please sign in now.`);
        // **NEW NAVIGATION**: Switch to Login view in the modal
        window.showAuthView('login'); 
        
    } catch (error) {
        console.error("Registration failed:", error);
        let friendlyError = "Registration failed. Please try again.";
        if (error.code === 'auth/email-already-in-use') {
            friendlyError = "The email address is already in use.";
        } else if (error.code === 'auth/invalid-email') {
            friendlyError = "The email address is not valid.";
        } else if (error.code === 'auth/weak-password') {
            friendlyError = "The password is too weak. Choose a stronger one.";
        }
        window.alertMessage(friendlyError);
    }
};

// 2. LOGIN: Triggers onAuthStateChanged which handles the file redirect
window.loginUser = async (email, password) => {
    if (!window.auth) return;

    try {
        await signInWithEmailAndPassword(window.auth, email, password);
        window.alertMessage(`Login successful! Loading your portal...`);
        window.hideAuthModal();
        // The redirection to the correct HTML file is handled by updateUIBasedOnRole.
        
    } catch (error) {
        console.error("Login failed:", error);
        let friendlyError = "Login failed. Please check your email and password.";
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            friendlyError = "Invalid email or password.";
        }
        window.alertMessage(friendlyError);
    }
};

// 3. LOGOUT: Redirects all users to index.html
window.logoutUser = async () => {
    if (!window.auth) return;
    try {
        await signOut(window.auth);
        window.alertMessage('You have been successfully logged out. Redirecting.');
        // **NEW NAVIGATION**: Redirect to the default page after successful logout
        window.location.href = 'index.html'; 
    } catch (error) {
        console.error("Logout failed:", error);
        window.alertMessage(`Logout failed: ${error.message}`);
    }
};


// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Attach toggle listener to mobile button
    document.getElementById('mobile-menu-btn').addEventListener('click', toggleMobileMenu);
    // Initial Auth Modal state: force login tab to be active for better UX
    showAuthView('login'); 
});

// Initialize Firebase when the script loads
initFirebase();