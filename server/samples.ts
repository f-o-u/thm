import type { DemoSample } from '../shared/types.ts';

export const DEMO_SAMPLES: DemoSample[] = [
  {
    id: 'ecommerce',
    title: 'E-Commerce Website',
    projectType: 'Web Storefront',
    summary: 'Classic vague store request mixing clear payment needs with subjective aesthetics.',
    clientRequest:
      'I need a modern e-commerce website for my handmade ceramics shop. It should be easy to use, secure and delivered quickly. Include online payments and product filtering by category. I will provide the product images and descriptions.',
  },
  {
    id: 'mobile-app',
    title: 'Fitness Mobile Application',
    projectType: 'Mobile App',
    summary: 'Cross-platform ambiguity with unspecified offline mode, hardware sync, and launch window.',
    clientRequest:
      'We want a mobile app for our local gym members to book classes and track workouts. It needs to look attractive, feel fast, and send workout reminders. Members should be able to log in with their phone number. We want to launch soon before our summer campaign.',
  },
  {
    id: 'portfolio',
    title: 'Architect Portfolio Website',
    projectType: 'Portfolio Site',
    summary: 'Clean visual showcase request with missing CMS ownership, domain, and case study scope.',
    clientRequest:
      'I am an independent architect looking for a professional portfolio website to showcase 12 residential projects. Visitors should be able to view high quality project galleries and send an inquiry through a contact form. The design should be simple and clean. I already have a custom domain.',
  },
  {
    id: 'college-system',
    title: 'College Management System',
    projectType: 'Institutional Portal',
    summary: 'Large multi-role system with major missing data migration, RBAC, and hosting details.',
    clientRequest:
      'Our college needs a web-based management system to handle student attendance, semester exam results, and fee receipts. Faculty should upload attendance daily and admins need downloadable monthly reports. It must be scalable and user-friendly for non-technical staff. We hope to start testing next semester.',
  },
  {
    id: 'ui-ux-redesign',
    title: 'SaaS Dashboard UI/UX Redesign',
    projectType: 'UI/UX Design',
    summary: 'Design-only engagement missing deliverable format, design system scope, and handoff needs.',
    clientRequest:
      'Our B2B logistics dashboard feels outdated and customers complain it is hard to navigate. We need a UI/UX redesign that makes the analytics screen intuitive and modern. You will work with our existing product manager to review screens weekly. Final designs should be ready quickly for our engineering sprint.',
  },
];
