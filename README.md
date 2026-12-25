Pandhare

Website for Pandhare, a mortar and pipeline service workshop in Alandi. Customers can see services and product prices, and message the shop on WhatsApp. Staff log in to track service jobs, manage products and stock, and send bills on WhatsApp.

Built with plain HTML, CSS and JavaScript. Data and staff login use Firebase. No build step.

<!-- Add screenshots here, for example: ![Home](docs/home.png) -->
Features

Public site

Home page with how servicing works, location and opening hours
Services page with an "Ask on WhatsApp" button on each service
Products page with category filters, prices, stock status and "Ask on WhatsApp"

Staff area (login required)

Jobs: add a job, filter by status, and move it from Received to In progress, Ready for pickup, then Delivered
Products: add, edit and delete products with price and stock. Low stock is flagged automatically.
Bills: unpaid and paid totals, "Send on WhatsApp" for each unpaid bill, tap a bill to mark it paid
Staff can create their own account with a staff code

Design

Full-screen black-to-silver gradient with a star effect
Pop animation on every button, switched off for people who have reduced motion turned on
Works on phones and desktops
Project structure
index.html   Page shell, header and bottom tabs
style.css    All styling
app.js       Pages, staff area, Firebase and demo data
Run it locally
Download or clone this repo.
Open the folder in VS Code and start it with the Live Server extension (right-click index.html, then "Open with Live Server").

With no Firebase keys set, the site runs in demo mode. It starts with sample products, jobs and bills, any email and password will log you in, and changes are saved in your browser only. This is the quickest way to try everything.

Connect Firebase
Create a project at the Firebase console.
Add a Web app and copy its config.
Turn on Authentication, then Sign-in method, then Email/Password.
Create a Firestore Database.
Paste your config into the top of app.js:
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};
Once the key no longer starts with YOUR, demo mode switches off.

In Firestore, open Rules and publish:
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{id} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /jobs/{id}  { allow read, write: if request.auth != null; }
    match /bills/{id} { allow read, write: if request.auth != null; }
  }
}
Anyone can read products. Only logged-in staff can change products or see jobs and bills.

Settings in app.js
Setting	What it does
firebaseConfig	Your Firebase keys
WHATSAPP	Shop WhatsApp number with country code, no + or spaces, for example 919800000000
STAFF_CODE	Code new staff must enter to create an account. Change it before going live.
LOW	Stock at or below this number shows as low stock. Default is 10.
CATS	Order of the product category buttons
Security notes
STAFF_CODE can be read by anyone who views the page source, so it only stops casual sign-ups. Once your staff have accounts, turn off new sign-ups in Firebase, or change the Firestore rules to allow writes only from your staff emails:
allow write: if request.auth != null
  && request.auth.token.email in ['owner@example.com', 'staff@example.com'];
Firebase web keys are meant to be public. Your Firestore rules are what protect the data, so keep them strict.
Deploy on Netlify
Push this folder to GitHub.
In Netlify, choose Add new site, then Import an existing project, and pick the repo.
Leave the build command empty and set the publish directory to the folder holding index.html.
In Firebase, under Authentication, then Settings, then Authorized domains, add your Netlify domain.

You can also drag the folder onto Netlify's deploy area for a quick test.

Ideas for later
Customer phone number on each job, so bills go straight to that customer's WhatsApp
Product photos
Job and bill search
Print or PDF bills
License

Add a LICENSE file of your choice before making the repo public.
