# JEWELLERY MANAGEMENT — Jewellery Management System

A full-stack Jewellery Shop Management Web Application built with **React + Vite**, **Tailwind CSS**, **Lucide React**, and **Firebase (Authentication + Cloud Firestore + Hosting)** on the **Firebase Spark (Free) Plan**.

## Features Implemented
- **Authentication & Security**: Firebase Email/Password sign-in, password reset, first-time manager name setup, and optional Quick-Unlock PIN (cryptographically hashed with SHA-256 + random salt; never bypasses Firebase Auth).
- **Dashboard**: Live Firestore statistics (Total, Completed, Pending, Delayed orders), Recent Orders, Upcoming Deadlines, Delay Alerts, and Quick Actions.
- **Place Order**: Auto-generated unique Order IDs, metal & purity-dependent rate auto-loading from Firestore, live INR cost breakdown, compressed design image upload or predefined SVG design gallery, and Order Confirmation modal.
- **Order List & Details**: Real-time search & multi-filter table, full Order Details modal with inline editing, goldsmith assignment, status progression, billing & payment recording, production timeline, printable order sheet, and delete confirmation.
- **Goldsmiths & Assignment**: Goldsmith directory with live workload metrics, unassigned order & Order ID assignment workflows, reassignment on deactivation, Manager Review queue, and a dedicated Goldsmith Workbench for goldsmith-role accounts.
- **Notifications & Delay Detection**: Automatic overdue & approaching-deadline detection, unread badge in header, category/read filters, and optional EmailJS/Webhook email delivery.
- **Settings & Audit Log**: Manager profile, configurable metal rates, goldsmith summary, Quick-PIN security, billing & shop info, order preferences, and immutable activity logs.

## Setup Instructions (Firebase Spark Free Plan)
1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/) (Spark free plan).
2. Enable **Authentication → Email/Password** and **Cloud Firestore**.
3. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` keys.
4. Deploy `firestore.rules` to your Firebase project:
   ```bash
   npx firebase deploy --only firestore:rules
   ```
5. (Optional) To enable email notifications for completed/delayed orders, configure `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, and `VITE_EMAILJS_PUBLIC_KEY` (or `VITE_EMAIL_WEBHOOK_URL`) in `.env`.
6. Run locally:
   ```bash
   npm install
   npm run dev
   ```
7. Build for Firebase Hosting:
   ```bash
   npm run build
   npx firebase deploy --only hosting
   ```
