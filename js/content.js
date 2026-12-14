/* Portfolio content — edited through admin.html (or by hand). Loaded by index.html. */
window.PORTFOLIO_CONTENT = {
  "profile": {
    "name": "Shafal Bhatta",
    "headline": "Software Developer",
    "specialization": "Backend Development | Frontend Development | Machine Learning",
    "tagline": "Reliable backends, modern interfaces and intelligent applications.",
    "intro": "I'm a Computer Engineering student and Software Developer passionate about building reliable backend systems, modern user interfaces, and intelligent applications. My primary experience is in Backend Development, where I work with modern technologies to develop APIs, manage databases, and build scalable application architectures. I also have hands-on experience developing frontend interfaces and complete full-stack applications, along with an interest in Machine Learning and NLP.",
    "status": "Open to opportunities",
    "email": "safalbhatta1@gmail.com",
    "phone": "+977 9702284145",
    "location": "Kathmandu, Nepal",
    "github": "https://github.com/safalbhatta",
    "linkedin": "https://linkedin.com/in/safalbhatta",
    "twitter": "https://twitter.com/bhattasafal1",
    "cv": "files/CV_Shafal_Bhatta.pdf",
    "photo": "assets/images/profile.jpg",
    "pillars": ["Backend Systems", "Frontend Interfaces", "Machine Learning & NLP"]
  },
  "about": {
    "paragraphs": [
      "I'm a Bachelor of Computer Engineering student at Everest Engineering College, with a focus on backend development.",
      "During my internship at Aslenix Tech and Solution Pvt. Ltd. I worked on a School ERP / Student Information System using NestJS, Prisma ORM and PostgreSQL: building REST APIs, writing Jest tests and helping improve performance and security.",
      "Beyond that, I build full-stack applications with React, Node.js, Express and MongoDB, and I've worked with React Native and Expo. My interest in Machine Learning and NLP led to SafeChat, a messaging platform that classifies messages using Sentence-BERT.",
      "I enjoy software architecture, solving problems properly, and learning new technologies."
    ],
    "facts": [
      { "label": "Studying", "value": "B.E. Computer Engineering" },
      { "label": "Internship", "value": "Backend Developer Intern, Aslenix" },
      { "label": "Backend", "value": "NestJS · Node.js · Express · Prisma" },
      { "label": "Databases", "value": "PostgreSQL · MongoDB" },
      { "label": "Frontend", "value": "React · React Native / Expo" },
      { "label": "Also", "value": "Machine Learning & NLP" }
    ]
  },
  "experience": [
    {
      "company": "Aslenix Tech and Solution Pvt. Ltd.",
      "role": "Backend Developer Intern",
      "location": "Buddhanagar, Kathmandu, Nepal",
      "duration": "May 2026 – August 2026",
      "description": "Worked as a Backend Developer Intern contributing to backend application development, API implementation, database management, testing, and optimization. Gained practical experience working with NestJS, Prisma ORM, PostgreSQL, and modern backend development practices.",
      "groups": [
        {
          "title": "Backend Development",
          "items": [
            "Developed and maintained REST APIs using NestJS and TypeScript.",
            "Worked with Prisma ORM and PostgreSQL for database operations and relational data management.",
            "Contributed to backend development of a School ERP / Student Information System.",
            "Implemented student information and document management functionalities.",
            "Developed document upload, listing, downloading, and deletion APIs using Multer.",
            "Implemented file validation for JPG, PNG, and PDF files, with a 5 MB upload limit."
          ]
        },
        {
          "title": "Testing & Quality Assurance",
          "items": [
            "Wrote unit tests using Jest.",
            "Worked on testing the Dashboard, Documents, and Guardians modules.",
            "Worked toward 100% unit test coverage for the specified modules.",
            "Performed manual API testing and endpoint validation."
          ]
        },
        {
          "title": "Performance & Security",
          "items": [
            "Worked on database indexing and query optimization.",
            "Implemented in-memory caching.",
            "Contributed to API response-size reduction through compression.",
            "Worked with rate limiting and Helmet for security improvements.",
            "Improved backend reliability and maintainability."
          ]
        }
      ]
    }
  ],
  "projects": [
    {
      "id": "school-erp",
      "title": "School ERP / Student Information System",
      "category": "Internship Experience | Backend Development",
      "type": "internship",
      "company": "Aslenix Tech and Solution Pvt. Ltd.",
      "summary": "Contributed to the backend development of a School ERP / Student Information System during my internship at Aslenix Tech and Solution Pvt. Ltd. Worked on student information management, document management APIs, database operations, testing, security, and performance optimization.",
      "stack": ["NestJS", "TypeScript", "Prisma ORM", "PostgreSQL", "REST APIs", "Jest", "Multer"],
      "features": [],
      "contributions": [
        "Student information management APIs.",
        "Student document management: upload, listing, downloading and deletion.",
        "File validation and upload handling.",
        "PostgreSQL database operations using Prisma ORM.",
        "Dashboard and Guardian module testing with Jest.",
        "Database indexing and optimization.",
        "Caching and API security improvements."
      ],
      "note": "Professional internship work. Source code and internal details are confidential and not public.",
      "github": "",
      "demo": "",
      "images": []
    },
    {
      "id": "pharmacy-pos",
      "title": "Pharmacy POS: Pharmacy Management System",
      "category": "Full-Stack Development",
      "type": "project",
      "company": "",
      "summary": "A pharmacy management and point-of-sale application designed to streamline pharmacy operations, including medicine inventory management, billing, stock monitoring, batch tracking, and sales management.",
      "stack": ["Java 21", "Spring Boot", "Spring Data JPA", "Thymeleaf", "MySQL", "Chart.js", "OpenPDF", "JavaMail"],
      "features": [
        "Role-based dashboards for admin, pharmacist, cashier and storekeeper.",
        "Batch-wise inventory with scheduled expiry-date and low-stock checks.",
        "Suppliers, purchase orders and delivery tracking.",
        "Billing and invoices with PDF generation.",
        "Cashier day-closing summary.",
        "Financial dashboards with monthly sales and expense charts.",
        "Email-based account activation and password reset."
      ],
      "contributions": [
        "Admin dashboard statistics and monthly sales reporting.",
        "Financial and expense pages with Chart.js graphs and payment-status charts.",
        "Account activation and password-reset flow through email links, including a resend option.",
        "Removed credentials from application configuration."
      ],
      "note": "",
      "github": "",
      "demo": "",
      "images": []
    },
    {
      "id": "restaurant-management",
      "title": "Restaurant Management System",
      "category": "Full-Stack Development",
      "type": "project",
      "company": "",
      "summary": "A MERN-stack restaurant management application designed to manage restaurant operations, including users, menu items, categories, and orders.",
      "stack": ["MongoDB", "Mongoose", "Express.js", "React", "Node.js"],
      "features": [
        "React frontend.",
        "Node.js and Express.js backend.",
        "MongoDB database integration.",
        "REST API development.",
        "JWT authentication.",
        "Password hashing using bcrypt.",
        "Menu management.",
        "Category management.",
        "Order management."
      ],
      "contributions": [
        "Frontend and backend development across the application.",
        "REST APIs, authentication and database models."
      ],
      "note": "",
      "github": "",
      "demo": "",
      "images": []
    },
    {
      "id": "safechat",
      "title": "SafeChat: ML-Based Messaging Platform",
      "category": "College Project | Full-Stack Development | Machine Learning | NLP",
      "type": "college",
      "company": "",
      "summary": "An intelligent real-time messaging platform integrating Machine Learning and Natural Language Processing to classify messages into normal, spam, abusive, and hateful categories.",
      "stack": ["React", "Node.js", "Express.js", "Socket.IO", "MongoDB", "Python", "Sentence-BERT", "Logistic Regression"],
      "features": [
        "Real-time messaging using Socket.IO.",
        "React-based frontend.",
        "Node.js and Express backend with MongoDB.",
        "ML-based message classification and moderation.",
        "Sentence-BERT embeddings using all-MiniLM-L6-v2.",
        "Logistic Regression classifier."
      ],
      "contributions": [],
      "note": "",
      "github": "",
      "demo": "",
      "images": []
    }
  ],
  "otherProjects": [
    { "title": "Skin Disease Classification", "description": "CNN model that classifies skin diseases across four classes.", "tags": ["Deep Learning", "Python"], "demo": "https://skin-disease-classification-using-cnn-u5kx.onrender.com" },
    { "title": "Prompt Analyzer", "description": "Scores prompts and suggests improvements with detailed analysis.", "tags": ["NLP", "Web App"], "demo": "https://prompt-analyzer20.onrender.com" },
    { "title": "GIF-Fusion", "description": "Merge and edit images into animated GIFs.", "tags": ["React", "Node.js"], "demo": "https://gif-fusion.onrender.com" },
    { "title": "imagetoolify", "description": "Image toolkit for PDF creation and compression.", "tags": ["JavaScript", "UI/UX"], "demo": "https://imagetoolify.netlify.app" }
  ],
  "skills": [
    { "title": "Backend Development", "icon": "fa-server", "items": ["NestJS", "Node.js", "Express.js", "TypeScript", "REST API Development", "JWT Authentication"] },
    { "title": "Frontend Development", "icon": "fa-display", "items": ["React", "React Native", "Expo", "JavaScript", "HTML", "CSS"] },
    { "title": "Database & ORM", "icon": "fa-database", "items": ["PostgreSQL", "MongoDB", "Prisma ORM", "Mongoose", "SQL"] },
    { "title": "Machine Learning & AI", "icon": "fa-brain", "items": ["Python", "scikit-learn", "Sentence-BERT", "Logistic Regression", "Natural Language Processing"] },
    { "title": "Tools & Testing", "icon": "fa-screwdriver-wrench", "items": ["Git", "GitHub", "Postman", "Jest", "VS Code"] }
  ],
  "education": [
    { "degree": "Bachelor of Computer Engineering", "institution": "Everest Engineering College", "university": "Pokhara University", "note": "" }
  ]
};
