/* Interactive controls for MedLoop GitHub Pages */

const TICKET_STEPS = [
  {
    badge: "Step 1 · Pending review",
    note: "Donor submits medicine name, strength, expiry date, city, plus required front & back pack photos.",
  },
  {
    badge: "Step 2 · Admin approved",
    note: "An admin inspects both photos and confirms readable future expiry, factory seal, and authenticity.",
  },
  {
    badge: "Step 3 · Pickup photos sent",
    note: "After a buyer purchases the pack, the driver photographs it at pickup for a second admin check.",
  },
  {
    badge: "Step 4 · Delivered",
    note: "Only after the admin clears the pickup photos can the driver mark the order Delivered.",
  },
];

const ROLES = {
  user: {
    badge: "Default Role · Donor & Buyer",
    title: "Donate unused packs or buy approved medicine.",
    desc: "One account covers both sides of the loop—no separate donor and buyer signups needed.",
    items: [
      "Submit sealed, in-date medicine with front, back, and optional extra photos",
      "Browse and purchase admin-approved listings filtered by medicine or city",
      "Track donation review status, rejection notes, and delivery progress in My Orders",
      "Apply to become an Admin as an Individual or Organization",
    ],
    creds: "user@medloop.org / user123",
    pages: ["Donate", "Buy", "My Orders"],
  },
  driver: {
    badge: "Field Verification Role",
    title: "Photograph every pack at pickup before delivery.",
    desc: "Drivers bridge donors and buyers with a second visual safety gate so nothing tampered slips through.",
    items: [
      "View assigned orders with medicine details and pickup instructions",
      "Upload front and back pickup photos directly to the Admin Review Queue",
      "Delivery stays locked until an admin approves the pickup photos",
      "Mark approved orders as Delivered in one click",
    ],
    creds: "driver@medloop.org / driver123",
    pages: ["Pickup Check", "Donate", "Buy", "My Orders"],
  },
  admin: {
    badge: "Safety Reviewer",
    title: "Verify every listing and every pickup check.",
    desc: "Admins keep the marketplace trustworthy by inspecting photos side by side before anything goes live or gets delivered.",
    items: [
      "Review pending donations with a mandatory 3-point safety checklist",
      "Compare driver pickup photos against original approved listing photos",
      "Approve, reject, or hold orders with clear notes for donors and drivers",
      "Monitor live inventory and delivery metrics on the Admin Dashboard",
    ],
    creds: "admin@medloop.org / admin123",
    pages: ["Review Queue", "Dashboard"],
  },
  master_admin: {
    badge: "Platform Governance",
    title: "Approve admin requests and appoint reviewers.",
    desc: "Master Admin holds full review access plus governance controls for onboarding trusted staff.",
    items: [
      "Review Individual and Organization admin applications from the queue",
      "Approve or deny requests—approved users are promoted automatically",
      "Appoint existing users as Admins directly by email",
      "Create new Admin accounts and manage staff roles securely",
    ],
    creds: "Configured via st.secrets['MASTER_ADMIN_PASSWORD']",
    pages: ["Review Queue", "Dashboard", "Admin Governance"],
  },
};

const ticketButtons = document.querySelectorAll(".ticket-step");
const ticketBadge = document.getElementById("ticket-badge");
const ticketNote = document.getElementById("ticket-note");

ticketButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const idx = Number(btn.dataset.step);
    ticketButtons.forEach((b) => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    if (TICKET_STEPS[idx]) {
      ticketBadge.textContent = TICKET_STEPS[idx].badge;
      ticketNote.textContent = TICKET_STEPS[idx].note;
    }
  });
});

const roleTabs = document.querySelectorAll(".role-tab");
const roleBadge = document.getElementById("role-badge");
const roleTitle = document.getElementById("role-title");
const roleDesc = document.getElementById("role-desc");
const roleList = document.getElementById("role-list");
const roleCreds = document.getElementById("role-creds");
const rolePages = document.getElementById("role-pages");

function renderRole(key) {
  const data = ROLES[key];
  if (!data) return;

  roleBadge.textContent = data.badge;
  roleTitle.textContent = data.title;
  roleDesc.textContent = data.desc;
  roleCreds.textContent = data.creds;

  roleList.innerHTML = "";
  data.items.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    roleList.appendChild(li);
  });

  rolePages.innerHTML = "";
  data.pages.forEach((p) => {
    const span = document.createElement("span");
    span.className = "page-chip";
    span.textContent = p;
    rolePages.appendChild(span);
  });
}

roleTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    roleTabs.forEach((t) => {
      const isSelected = t === tab;
      t.classList.toggle("active", isSelected);
      t.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
    renderRole(tab.dataset.role);
  });
});

const copyBtn = document.getElementById("copy-quickstart");
const quickstartCode = document.getElementById("quickstart-code");

if (copyBtn && quickstartCode) {
  copyBtn.addEventListener("click", async () => {
    const commands = [
      "git clone https://github.com/Secretscythe/medicine-waste-reduction.git",
      "cd medicine-waste-reduction",
      "pip install -r requirements.txt",
      "streamlit run app.py",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(commands);
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1800);
    } catch {
      copyBtn.textContent = "Copy manually";
    }
  });
}

const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}
