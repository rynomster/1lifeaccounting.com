/**
 * 1Life Accounting - Interactive Behaviors & Analytics Event Hooks
 * Built according to DESIGN.md specifications:
 * - Mobile navigation with Escape key support and focus management
 * - FAQ accordion toggling
 * - Low-friction consultation form validation & submission handling
 * - Analytics event tracking hooks (generate_lead, book_consultation_click, contact_email_click, contact_phone_click)
 */

document.addEventListener('DOMContentLoaded', () => {
  // Set current year in footer copyright
  const yearSpan = document.getElementById('current-year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  // Sticky header scroll behavior
  const header = document.querySelector('.site-header');
  if (header) {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
  }

  // Accessible Mobile Menu Toggle
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('primary-nav');

  if (menuToggle && navMenu) {
    const toggleMenu = (open) => {
      const shouldOpen = typeof open === 'boolean' ? open : menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(shouldOpen));
      if (shouldOpen) {
        navMenu.classList.add('open');
      } else {
        navMenu.classList.remove('open');
      }
    };

    menuToggle.addEventListener('click', () => toggleMenu());

    // Close menu on Escape key press
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('open')) {
        toggleMenu(false);
        menuToggle.focus();
      }
    });

    // Close menu when a navigation link is clicked
    navMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => toggleMenu(false));
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (navMenu.classList.contains('open') && !navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        toggleMenu(false);
      }
    });
  }

  // FAQ Accordion Toggling
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    if (trigger) {
      trigger.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        // Close others for clean UX
        faqItems.forEach(other => {
          other.classList.remove('open');
          const otherTrigger = other.querySelector('.faq-trigger');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        });

        if (!isOpen) {
          item.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    }
  });

  // Analytics Dispatch Helper
  const trackAnalyticsEvent = (eventName, params = {}) => {
    // If Google Analytics (gtag) or dataLayer exists, push event
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    } else if (window.dataLayer && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...params });
    }
  };

  // Event Tracking: Consultation CTA Clicks
  document.querySelectorAll('.cta-track').forEach(cta => {
    cta.addEventListener('click', (e) => {
      const ctaType = cta.getAttribute('data-cta') || 'general-cta';
      trackAnalyticsEvent('book_consultation_click', { cta_label: ctaType });
    });
  });

  // Event Tracking: Direct Contact Clicks
  document.querySelectorAll('.phone-track').forEach(phoneEl => {
    phoneEl.addEventListener('click', () => {
      trackAnalyticsEvent('contact_phone_click');
    });
  });

  document.querySelectorAll('.email-track').forEach(emailEl => {
    emailEl.addEventListener('click', () => {
      trackAnalyticsEvent('contact_email_click');
    });
  });

  // Form Validation & Submission: Consultation Form
  const form = document.getElementById('consultation-form');
  const successBanner = document.getElementById('form-success');

  if (form && successBanner) {
    const submitButton = document.getElementById('submit-btn');
    const statusTitle = document.getElementById('form-status-title');
    const statusMessage = document.getElementById('form-status-message');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      let isValid = true;

      // Validate Name
      const nameInput = document.getElementById('name');
      const nameGroup = document.getElementById('group-name');
      if (nameInput && nameGroup) {
        if (!nameInput.value.trim()) {
          nameGroup.classList.add('has-error');
          nameInput.setAttribute('aria-invalid', 'true');
          isValid = false;
        } else {
          nameGroup.classList.remove('has-error');
          nameInput.setAttribute('aria-invalid', 'false');
        }
      }

      // Validate Email (basic RFC format check)
      const emailInput = document.getElementById('email');
      const emailGroup = document.getElementById('group-email');
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (emailInput && emailGroup) {
        if (!emailInput.value.trim() || !emailPattern.test(emailInput.value.trim())) {
          emailGroup.classList.add('has-error');
          emailInput.setAttribute('aria-invalid', 'true');
          isValid = false;
        } else {
          emailGroup.classList.remove('has-error');
          emailInput.setAttribute('aria-invalid', 'false');
        }
      }

      // Validate Help Description
      const helpInput = document.getElementById('help');
      const helpGroup = document.getElementById('group-help');
      if (helpInput && helpGroup) {
        if (!helpInput.value.trim()) {
          helpGroup.classList.add('has-error');
          helpInput.setAttribute('aria-invalid', 'true');
          isValid = false;
        } else {
          helpGroup.classList.remove('has-error');
          helpInput.setAttribute('aria-invalid', 'false');
        }
      }

      if (!isValid) {
        trackAnalyticsEvent('form_error', { form_id: 'consultation_form' });
        // Focus first invalid field
        const firstError = form.querySelector('.form-group.has-error input, .form-group.has-error textarea');
        if (firstError) firstError.focus();
        return;
      }

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Sending…';
      }
      successBanner.style.display = 'none';

      let requestTimeout;
      let formServiceMessage = '';
      try {
        const ajaxEndpoint = form.action.replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/');
        const formData = Object.fromEntries(new FormData(form).entries());
        const controller = new AbortController();
        requestTimeout = window.setTimeout(() => controller.abort(), 15000);
        const response = await fetch(ajaxEndpoint, {
          method: 'POST',
          body: JSON.stringify(formData),
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json'
          },
          signal: controller.signal
        });
        const result = await response.json();
        formServiceMessage = typeof result.message === 'string' ? result.message : '';

        if (!response.ok || String(result.success).toLowerCase() !== 'true') {
          throw new Error('Form submission was not accepted');
        }

        form.reset();
        if (statusTitle) statusTitle.textContent = 'Enquiry sent';
        if (statusMessage) statusMessage.textContent = 'Thank you. Your enquiry has been sent to our team. We will be in touch.';
        successBanner.dataset.state = 'success';
        successBanner.style.display = 'block';
        successBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        trackAnalyticsEvent('generate_lead', {
          form_destination: 'formsubmit',
          event_category: 'engagement'
        });
      } catch (error) {
        const activationRequired = /activat/i.test(formServiceMessage);
        if (statusTitle) {
          statusTitle.textContent = activationRequired
            ? 'One-time form activation is needed'
            : error.name === 'AbortError'
              ? 'We could not confirm delivery'
              : 'We could not send your enquiry';
        }
        if (statusMessage) {
          statusMessage.innerHTML = activationRequired
            ? 'Check <a href="mailto:info@1lifeaccounting.com" class="email-track">info@1lifeaccounting.com</a> and its spam folder for FormSubmit’s activation email, then click its confirmation link. FormSubmit says it will forward pending submissions after activation. You can also <a href="mailto:info@1lifeaccounting.com" class="details-email email-track">email your details directly</a>.'
            : 'The form service did not confirm receipt. Your enquiry may still have been sent. To make sure we receive your details, <a href="mailto:info@1lifeaccounting.com" class="details-email email-track">email them to info@1lifeaccounting.com</a>.';
          statusMessage.querySelectorAll('.email-track').forEach(emailLink => {
            emailLink.addEventListener('click', () => trackAnalyticsEvent('contact_email_click'));
          });
          const detailsEmail = statusMessage.querySelector('.details-email');
          if (detailsEmail) {
            const values = new FormData(form);
            const subject = encodeURIComponent('1Life Accounting consultation enquiry');
            const body = encodeURIComponent(
              `Name: ${values.get('name') || ''}\n` +
              `Email: ${values.get('email') || ''}\n` +
              `Company: ${values.get('company') || 'N/A'}\n` +
              `Phone: ${values.get('phone') || 'N/A'}\n\n` +
              `Enquiry:\n${values.get('help') || ''}`
            );
            detailsEmail.href = `mailto:info@1lifeaccounting.com?subject=${subject}&body=${body}`;
          }
        }
        successBanner.dataset.state = 'error';
        successBanner.style.display = 'block';
        successBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } finally {
        window.clearTimeout(requestTimeout);
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = 'Send Enquiry';
        }
      }
    });

    // Clear error states on input
    ['name', 'email', 'help'].forEach(fieldId => {
      const field = document.getElementById(fieldId);
      const group = document.getElementById(`group-${fieldId}`);
      if (field && group) {
        field.addEventListener('input', () => {
          const value = field.value.trim();
          const isValidField = fieldId === 'email'
            ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
            : Boolean(value);
          if (group.classList.contains('has-error') && isValidField) {
            group.classList.remove('has-error');
            field.setAttribute('aria-invalid', 'false');
          }
        });
      }
    });
  }
});
