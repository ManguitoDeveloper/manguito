@REDACTED=false
@NAME=Daniel Hernández||Hidden Name
@EMAIL=hello@manguito-dev.com||fake@email.com
@PHONE=+58 (424) 356-2764||(555) 123-5555
@SITE=manguito-dev.com||example.com
@LOCATION=SAN DIEGO, CARABOBO, VE
@GITHUB=github.com/ManguitoDeveloper||example.com
@LINKEDIN=linkedin.com/in/manguito-dev/

# {NAME}

<div class="section headerInfo">

- [{EMAIL}](mailto:{EMAIL})
- [{GITHUB}](https://{GITHUB})
- [{LINKEDIN}](https://{LINKEDIN})
- {PHONE}
- [{SITE}](https://{SITE})
- {LOCATION}

</div>

Professional summary
--------------------------- 
Full-stack mobile developer who builds apps end to end, from the React Native / Expo screen to the Node.js API and the PostgreSQL database. Currently building a fintech app for credit scores and consumer financing; before that, the front end of four Expo apps in under four months, a B2B SaaS rebuild for a European consultancy, and banking systems in Costa Rica. Comfortable starting projects from scratch, modernizing legacy code, and working inside an existing team.

Experience
--------------------------- 

### Full-Stack Mobile Developer – Crediscore <span class="spacer"></span> JUN 2026 &mdash; PRESENT
- Full-stack mobile developer at Crediscore, a Venezuelan credit-scoring and consumer-financing fintech — delivering features end-to-end, from the React Native / Expo app through the Fastify / Prisma API down to the PostgreSQL data model.
- Shipped the identity and account-security stack: KYC capture with cédula OCR + liveness (including the Python OCR microservice) with a server-side attempt budget and a human-review fallback, SMS OTP phone verification, passkeys, Google / Apple account linking under a one-account, many-sign-in-methods model, PIN / biometric app lock, and a security center with active devices and remote session revocation — built on Better Auth, CASL authorization, and PostgreSQL Row-Level Security.
- Built the financing-repayment experience: redesigned financing and payment-history screens, a payment-method-keyed pay flow with multi-installment and partial payments, bank and payment-method rails, and localized (es/en) push + in-app payment notifications for allied merchants, driven by a PostgreSQL outbox with pg_cron.
- Ported the web platform's financial-certification request flow to mobile (a step-by-step dossier covering income, balance sheet, assets, and bank accounts) and redesigned the business module, rebuilding the commercial offer for allied merchants as a guided wizard.
- Led an app-wide visual overhaul on the Tamagui design system — rebuilt the Home, Financing, Services, Profile, and Security surfaces, unified landing, login, registration, and onboarding into one animated sheet flow, and added Skia shader gradient backgrounds, a Reanimated motion system, app-wide Montserrat typography, a Lottie asset pipeline, and system-default language switching via i18next.
- Hardened production: root-caused a crash cluster affecting hundreds of users, added global error boundaries and 401 session-expiry recovery, and built the runtime control platform — force-update (HTTP 426) app lock, admin broadcast push, and in-app OTA updates (EAS Update) published automatically from CI, with a push-triggered update prompt.
- Operated an AI-orchestrated delivery workflow (a Claude Code multi-agent team with planning, code-review, and security-audit gates) to sustain this throughput alongside the in-house team.  
**Technologies:** React Native, Expo, Tamagui, TanStack Query, Zod, CASL, Better Auth, Passkeys (WebAuthn), Reanimated, Skia, Lottie, FlashList, i18next, Fastify, Prisma, PostgreSQL (RLS, pg_cron), Redis, S3/MinIO, Firebase Cloud Messaging, EAS Build / Update, Meta SDK, Claude Code.

### Software Development Consultant (Part-time) – Confidential Client <span class="spacer"></span> APR 2026 &mdash; AUG 2026
- Part-time consultant rebuilding a specialized B2B SaaS platform for a European software consultancy, leading the majority of the development workload alongside the client's internal team (client and product under NDA).
- Built the NestJS backend and shipped the MVP of the new Angular web app, with automated tests and CI.  
**Technologies:** Angular 21, NestJS 11, TypeORM, PostgreSQL, Jest, Cypress, GitLab.

### Full-Stack Developer – Esthetiqo CA <span class="spacer"></span> MAY 2025 &mdash; JUN 2026
- Built the front end of 4 React Native / Expo mobile apps for Esthetiqo's clients in under 4 months (Feb–May 2026) — screens, navigation, and state, handed over ready for each client's team to connect its own API — on a shared stack of Expo Router, Reanimated 4, Gesture Handler, Zustand, React Hook Form, and i18next.
- Architected a reusable Expo base template with typed navigation, theming, internationalization, and Maestro E2E pipelines, then applied it across the four apps.
- Integrated native graphics and high-performance animations with @shopify/react-native-skia in one of the apps, and built camera + image-picker retouch workflows powered by Expo Camera and Expo Image Picker in another.
- Set up EAS builds and OTA updates for iOS and Android across the four apps.
- Maintained the company's other platforms and landing pages assigned to me, from the screen to the database — extending a NestJS API with file upload and preview in the chat via Firebase Cloud Storage, and integrating Metricool (social media insights) and Zexel (payment processing).  
**Technologies:** React Native, Expo, Expo Router, Reanimated, Gesture Handler, Skia, Zustand, React Hook Form, i18next, Maestro, EAS, NestJS, PostgreSQL, MongoDB, Prisma, Firebase Cloud Storage.

### Freelance Web Developer <span class="spacer"></span> DEC 2024 &mdash; PRESENT
- Designed and developed an interactive web page for Clínica Terré ([test.terre.cl/welcome](https://test.terre.cl/welcome)), featuring a custom Angular 15 tool that helps users determine the most suitable alopecia treatment and automatically sends personalized results via email.  
- Built a Next.js endometriosis screening app for Dr. Carlos Camus ([www.test.drcarloscamus.cl](https://www.test.drcarloscamus.cl)), featuring a multi-step diagnostic questionnaire with internal scoring, lead capture, and automated personalized results delivered via the Resend email API with React Email templates.  
- Created the website for OVR Hotel (Orlando, Florida) ([www.ovrhotel.com](https://www.ovrhotel.com)) using Gulp and integrated the Octorate booking engine for seamless reservation management.  
**Technologies:** Angular, Next.js, PHP, MySQL, MariaDB, Nginx, Pm2, Gulp, JavaScript, TypeScript, React Hook Form, Zod, Zustand, Tailwind, Resend, React Email, SCSS, LESS.

### Programmer – Comercializadora 2014 <span class="spacer"></span> DEC 2024 &mdash; MAR 2025
- Designed and developed a warranty and repair orders system from scratch as the sole full-stack developer.  
- Built a customer-facing landing page enabling clients to track repair orders in real time.  
- Automated data merging and normalization processes using Python scripts to support cross-departmental operations.  
**Technologies:** Angular, NestJS, MySQL, MariaDB, JavaScript, TypeScript, Python, REST API, SCSS, LESS.

### Application Analyst – Intelix Synergy 2014 <span class="spacer"></span> SEP 2022 &mdash; NOV 2024
- Migrated legacy projects to modern Java versions, enhancing performance and security.  
- Developed and integrated new authentication services using OTP across multiple applications, including a POS system and transactional backend.  
- Refactored an e-commerce project built in Angular to implement responsive design.  
- Configured Firebase for a real-time queue ticket platform and optimized SQL queries for improved performance.  
**Technologies:** Angular, RxJS, Angular Material, AngularJS, TypeScript, JavaScript, CSS, Sass, LESS, Tailwind, Bootstrap, Java, Spring Boot, PHP, CodeIgniter 2, jQuery, Zend Framework, Microsoft SQL Server, MySQL, Firebase, REST, MVC, SOAP.

Education
--------------------------- 

**Bachelor's Degree in Computer Engineering**  
José Antonio Páez University | 2018 – 2022  
- Graduated with an academic index of 16.875 / 20.0, ranking first among 10th-semester students.  
- **Final Project:** “Freshers” – A blockchain game built with Solidity smart contracts and a Next.js frontend.  
Repository: [https://github.com/simetb/blockchain_tesis_game](https://github.com/simetb/blockchain_tesis_game)  

Skills
--------------------------- 
- **Programming Languages:** JavaScript, TypeScript, Python, Java.
- **Frameworks & Libraries:** Angular, React, React Native, Next.js, Expo, Expo Router, Tamagui, Spring Boot, CodeIgniter 2, Node.js, Express, NestJS, Fastify, RxJS, Angular Material, Prisma, TanStack Query, Zod, Better Auth, CASL, Framer Motion, Reanimated, Skia, Zustand, React Hook Form, i18next, anime.js.
- **Styling & Design:** SCSS, LESS, Tailwind, Bootstrap; Figma, Photoshop, Illustrator, Canva.
- **Databases:** PostgreSQL, Redis, MongoDB, MySQL, MariaDB, Microsoft SQL Server, Firebase, Firebase Cloud Storage, GraphCMS.
- **Tools & Platforms:** Git, GitHub, GitLab, Jira, Slack, Asana, Nginx, Insomnia, Postman, Linux, CMD, Maestro, EAS, Turborepo.
- **AI-Assisted Development:** Claude Code — agentic coding workflows, AI-orchestrated full-stack development, multi-agent code review.

Certificates
---------------------------  
- [EF SET English Certificate 79/100 (C2 Proficient)](https://cert.efset.org/Wj3T6C)
