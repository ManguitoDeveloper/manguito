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

Resumen profesional
---------------------------  
Desarrollador full-stack mobile que construye apps de punta a punta, desde la pantalla en React Native / Expo hasta la API en Node.js y la base de datos PostgreSQL. Hoy desarrollo una app fintech de score crediticio y financiamiento al consumo; antes, el front-end de cuatro apps con Expo en menos de cuatro meses, la reconstrucción de un SaaS B2B para una consultora europea y sistemas bancarios en Costa Rica. Cómodo iniciando proyectos desde cero, modernizando código heredado y trabajando dentro de un equipo existente.

Experiencia
---------------------------  

### Full-Stack Mobile Developer – Crediscore <span class="spacer"></span> JUN 2026 &mdash; PRESENTE
- Desarrollador full-stack mobile en Crediscore, fintech venezolana de puntaje crediticio y financiamiento al consumo — entregando features de extremo a extremo, desde la app React Native / Expo hasta la API Fastify / Prisma y el modelo de datos en PostgreSQL.
- Entregué la capa de identidad y seguridad de cuenta: captura KYC con OCR de cédula + prueba de vida (incluyendo el microservicio de OCR en Python) con presupuesto de intentos en servidor y paso a revisión humana, verificación telefónica con OTP por SMS, passkeys, vinculación de cuentas Google / Apple bajo un modelo de una cuenta con múltiples métodos de inicio de sesión, bloqueo de app con PIN / biometría y un centro de seguridad con dispositivos activos y revocación remota de sesiones — sobre Better Auth, autorización con CASL y Row-Level Security en PostgreSQL.
- Construí la experiencia de pago de financiamientos: rediseño de las pantallas de financiamientos e historial de pagos, un flujo de pago por método con pagos de múltiples cuotas y pagos parciales, canales de bancos y métodos de pago, y notificaciones push e in-app de pagos a comercios aliados localizadas (es/en), impulsadas por un outbox en PostgreSQL con pg_cron.
- Llevé a la app móvil el flujo de solicitud de certificaciones financieras de la plataforma web (un expediente paso a paso con ingresos, balance general, activos y cuentas bancarias) y rediseñé el módulo de negocios, reconstruyendo la oferta comercial para comercios aliados como un asistente guiado.
- Lideré un rediseño visual de toda la app sobre el design system Tamagui — reconstruí las superficies de Home, Financiamientos, Servicios, Perfil y Seguridad, unifiqué landing, login, registro y onboarding en un único flujo de sheet animado, y añadí fondos de gradientes con shaders en Skia, un sistema de movimiento con Reanimated, tipografía Montserrat a nivel de app, un pipeline de assets Lottie y selección de idioma con default del sistema vía i18next.
- Endurecí producción: diagnostiqué la causa raíz de un clúster de crashes que afectaba a cientos de usuarios, añadí error boundaries globales y recuperación de sesión expirada (401), y construí la plataforma de control de runtime — bloqueo por actualización forzada (HTTP 426), push broadcast administrativo y actualizaciones OTA in-app (EAS Update) publicadas automáticamente desde CI, con aviso de actualización disparado por push.
- Operé un flujo de entrega orquestado con IA (equipo multi-agente en Claude Code con gates de planificación, revisión de código y auditoría de seguridad) para sostener este ritmo junto al equipo interno.  
**Tecnologías:** React Native, Expo, Tamagui, TanStack Query, Zod, CASL, Better Auth, Passkeys (WebAuthn), Reanimated, Skia, Lottie, FlashList, i18next, Fastify, Prisma, PostgreSQL (RLS, pg_cron), Redis, S3/MinIO, Firebase Cloud Messaging, EAS Build / Update, Meta SDK, Claude Code.

### Consultor de Desarrollo de Software (Medio Tiempo) – Cliente Confidencial <span class="spacer"></span> ABR 2026 &mdash; AGO 2026
- Consultor a medio tiempo en la reconstrucción de una plataforma SaaS B2B especializada para una consultora de software europea, liderando la mayor parte de la carga de desarrollo junto al equipo interno del cliente (cliente y producto bajo NDA).
- Construí el backend en NestJS y entregué el MVP de la nueva aplicación web en Angular, con pruebas automatizadas y CI.  
**Tecnologías:** Angular 21, NestJS 11, TypeORM, PostgreSQL, Jest, Cypress, GitLab.

### Full-Stack Developer – Esthetiqo CA <span class="spacer"></span> MAY 2025 &mdash; JUN 2026
- Construí el front-end de 4 apps en React Native / Expo para clientes de Esthetiqo en menos de 4 meses (Feb–May 2026), listas para conectar la API de cada cliente, sobre un stack compartido de Expo Router, Reanimated 4, Gesture Handler, Zustand, React Hook Form e i18next.
- Diseñé una plantilla base reutilizable en Expo con navegación tipada, theming, internacionalización y pipelines E2E con Maestro, y la apliqué en las cuatro apps.
- Integré gráficos nativos y animaciones de alto rendimiento con @shopify/react-native-skia en una de las apps, y construí en otra flujos de cámara y selección de imágenes para retoque usando Expo Camera y Expo Image Picker.
- Configuré builds con EAS y actualizaciones OTA para iOS y Android en las cuatro apps.
- Mantuve otras plataformas y landing pages de la empresa en todas sus capas y extendí una API NestJS: archivos en el chat vía Firebase Cloud Storage, e integré Metricool (métricas de redes sociales) y Zexel (procesamiento de pagos).  
**Tecnologías:** React Native, Expo, Expo Router, Reanimated, Gesture Handler, Skia, Zustand, React Hook Form, i18next, Maestro, EAS, NestJS, PostgreSQL, MongoDB, Prisma, Firebase Cloud Storage.

### Freelance Web Developer <span class="spacer"></span> DIC 2024 &mdash; PRESENTE
- Diseñé y desarrollé una página web interactiva para Clínica Terré ([test.terre.cl/welcome](https://test.terre.cl/welcome)), incorporando una prueba personalizada en Angular 15 para determinar el tratamiento de alopecia más adecuado para el usuario y enviar resultados personalizados por correo electrónico.  
- Desarrollé una aplicación de screening de endometriosis en Next.js para el Dr. Carlos Camus ([www.test.drcarloscamus.cl](https://www.test.drcarloscamus.cl)), con un cuestionario diagnóstico multietapa con scoring interno, captura de leads y envío automático de resultados personalizados por correo electrónico mediante la API de Resend con plantillas en React Email.  
- Creé el sitio web para OVR Hotel (Orlando, Florida) ([www.ovrhotel.com](https://www.ovrhotel.com)) utilizando Gulp e integré el motor de reservas Octorate para una gestión de reservas sin interrupciones.  
**Tecnologías:** Angular, Next.js, PHP, MySQL, MariaDB, Nginx, Pm2, Gulp, JavaScript, TypeScript, React Hook Form, Zod, Zustand, Tailwind, Resend, React Email, SCSS, LESS.

### Programador – Comercializadora 2014 <span class="spacer"></span> DIC 2024 &mdash; MAR 2025
- Diseñé y desarrollé desde cero un sistema de órdenes de garantía y reparación, actuando como único desarrollador full stack del proyecto.  
- Implementé una landing page para clientes, permitiendo el seguimiento en tiempo real de las órdenes de reparación mediante un formulario de rastreo.
- Automaticé la fusión y normalización de datos de clientes mediante ejecutables en Python, facilitando el análisis y la integración entre departamentos.  
**Tecnologías:** Angular, NestJS, MySQL, MariaDB, JavaScript, TypeScript, Python, REST API, SCSS, LESS.

### Analista de Aplicaciones – Intelix Synergy 2014 <span class="spacer"></span> SEP 2022 &mdash; NOV 2024
- Migré proyectos legados a versiones modernas de Java, mejorando su rendimiento y seguridad.  
- Desarrollé e integré servicios de autenticación con OTP en múltiples aplicaciones, incluyendo una aplicación de punto de venta (POS) y el backend transaccional.  
- Realicé refactorización de código en un proyecto de e-commerce construido en Angular, implementando un diseño responsivo.  
- Configuré Firebase para una plataforma de tickets en tiempo real y optimicé consultas SQL para mejorar la eficiencia y confiabilidad en las operaciones de la base de datos.  
**Tecnologías:** Angular, RxJS, Angular Material, AngularJS, TypeScript, JavaScript, CSS, Sass, LESS, Tailwind, Bootstrap, Java, Spring Boot, PHP, CodeIgniter 2, jQuery, Zend Framework, Microsoft SQL Server, MySQL, Firebase, REST, MVC, SOAP.

Educación
---------------------------  
**Título en Ingeniería de Computación**  
Universidad José Antonio Páez | 2018 – 2022  
- Graduado con un índice académico de 16.875 / 20.0, ocupando el primer lugar del 10º semestre.  
- **Proyecto Final:** “Freshers” – Juego blockchain construido con contratos inteligentes en Solidity y un frontend en Next.js. Ver en: [https://github.com/simetb/blockchain_tesis_game](https://github.com/simetb/blockchain_tesis_game).

Habilidades
---------------------------  
- **Lenguajes de Programación:** JavaScript, TypeScript, Python, Java.
- **Frameworks y Librerías:** Angular, React, React Native, Next.js, Expo, Expo Router, Tamagui, Spring Boot, CodeIgniter 2, Node.js, Express, NestJS, Fastify, RxJS, Angular Material, Prisma, TanStack Query, Zod, Better Auth, CASL, Framer Motion, Reanimated, Skia, Zustand, React Hook Form, i18next, anime.js.
- **Estilos y Diseño:** SCSS, LESS, Tailwind, Bootstrap; Figma, Photoshop, Illustrator, Canva.
- **Bases de Datos:** PostgreSQL, Redis, MongoDB, MySQL, MariaDB, Microsoft SQL Server, Firebase, Firebase Cloud Storage, GraphCMS.
- **Herramientas y Plataformas:** Git, GitHub, GitLab, Jira, Slack, Asana, Nginx, Insomnia, Postman, Linux, CMD, Maestro, EAS, Turborepo.
- **Desarrollo Asistido por IA:** Claude Code — flujos agénticos de codificación, desarrollo full-stack orquestado con IA, revisión de código multi-agente.

## Certificaciones
- [EF SET English Certificate 79/100 (C2 Proficient)](https://cert.efset.org/Wj3T6C)