import $ from 'jquery';

$(document).ready(() => {
  // Theme toggle
  $('#dark-theme-toggle').on('click', () => {
    $('body').toggleClass('light-theme dark-theme');

    // Update local storage
    if ($('body').hasClass('dark-theme')) {
      localStorage.setItem('theme', 'dark');
    } else {
      localStorage.setItem('theme', 'light');
    }
  });

  const theme = localStorage.getItem('theme');
  if (theme === 'dark') {
    $('body').removeClass('light-theme').addClass('dark-theme');
  } else {
    $('body').removeClass('dark-theme').addClass('light-theme');
  }

  setTimeout(() => {
    $('body').removeClass('no-transition');
  }, 1000);

  // if on the home page, add transparent class to the menu
  if (window.location.pathname === '/') {
    const $menu = $('.menu');
    $menu.addClass('transparent top dark-theme');

    $(window).on('scroll', function () {
      if ($(this).scrollTop() > 0) {
        $menu.addClass('scrolled').removeClass('top dark-theme transparent');
      } else {
        $menu.removeClass('scrolled').addClass('top dark-theme transparent');
      }
    });
  }

  const $mainMenu = $('#mainMenu');
  const $menuToggle = $('#menuToggle');

  // The hamburger only shows in the phone layout.
  const isPhoneLayout = () => $menuToggle.is(':visible');

  // On phones the nav and the account menu open as panels under the header
  // bar, which sits lower than the viewport top while the banner is visible.
  const syncPanels = () => {
    if (!$mainMenu.length) {
      return;
    }

    const navOpen = $mainMenu.hasClass('open');
    const accountOpen = $mainMenu.find('.menu__right .dropdown.open').length > 0;
    const panelOpen = isPhoneLayout() && (navOpen || accountOpen);

    $menuToggle.attr('aria-expanded', String(navOpen));
    $mainMenu.toggleClass('panel-open', panelOpen);
    // Keep keyboard focus out of the page behind an open panel.
    $mainMenu.siblings().prop('inert', panelOpen);
    if (panelOpen) {
      $mainMenu[0].style.setProperty(
        '--menu-panel-top',
        `${$mainMenu[0].getBoundingClientRect().bottom}px`,
      );
    }
  };

  const closeNav = () => {
    $mainMenu.removeClass('open');
    syncPanels();
  };

  const closeSubMenus = ($subs) => {
    $subs.removeClass('open').find('> .dropdown__sub-toggle').attr('aria-expanded', 'false');
  };

  const closeDropdowns = ($dropdowns) => {
    $dropdowns.removeClass('open').find('> .dropdown__toggle').attr('aria-expanded', 'false');
    closeSubMenus($dropdowns.find('.dropdown__sub'));
    syncPanels();
  };

  const openDropdown = ($dropdown) => {
    $dropdown.addClass('open').find('> .dropdown__toggle').attr('aria-expanded', 'true');
    syncPanels();
  };

  $menuToggle.on('click', (e) => {
    $mainMenu.toggleClass('open');
    syncPanels();

    // The toggle comes after the nav in the DOM, so keyboard users are moved into it.
    if (e.detail === 0 && $mainMenu.hasClass('open')) {
      $('#menuNav').find('a, button').first().trigger('focus');
    }
  });

  // A click on the bar or the backdrop around an open panel closes it.
  $mainMenu.on('click', (e) => {
    if (e.target === e.currentTarget) {
      closeNav();
    }
  });

  $(document).on('keydown', (e) => {
    if (e.key === 'Escape' && $mainMenu.hasClass('panel-open')) {
      const navWasOpen = $mainMenu.hasClass('open');
      $mainMenu.removeClass('open');
      closeDropdowns($('.dropdown'));
      if (navWasOpen) {
        $menuToggle.trigger('focus');
      }
    }
  });

  $(window).on('resize', () => {
    // Do not carry an open phone nav into the desktop layout and back.
    if (!isPhoneLayout()) {
      $mainMenu.removeClass('open');
    }
    syncPanels();
  });

  // Coming back through the history cache should not show a phone panel left open.
  $(window).on('pageshow', (e) => {
    if (e.originalEvent.persisted && isPhoneLayout()) {
      $mainMenu.removeClass('open');
      closeDropdowns($('.dropdown'));
    }
  });

  // Dropdown toggles — the whole parent control opens/closes the child menu.
  $('.dropdown__toggle').on('click', function (e) {
    e.preventDefault();
    e.stopPropagation();

    const $parent = $(this).closest('.dropdown');
    const isOpen = $parent.hasClass('open');

    closeDropdowns($('.dropdown').not($parent));

    if (isOpen) {
      closeDropdowns($parent);
    } else {
      // Only one phone panel at a time: opening the account menu closes the nav.
      if (!$parent.closest('#menuNav').length) {
        $mainMenu.removeClass('open');
      }
      openDropdown($parent);
    }
  });

  // Account menu sub-items (username, Workspace settings, Accounting / Billing,
  // My data) open on hover via CSS on desktop; this click handler covers
  // touch/keyboard use.
  $('.dropdown__sub-toggle').on('click', function (e) {
    e.preventDefault();
    e.stopPropagation();

    const $sub = $(this).closest('.dropdown__sub');
    const isOpen = $sub.hasClass('open');

    closeSubMenus($sub.siblings('.dropdown__sub'));

    if (isOpen) {
      closeSubMenus($sub);
    } else {
      $sub.addClass('open');
      $(this).attr('aria-expanded', 'true');
    }
  });

  $('.dropdown').on('keydown', function (e) {
    if (e.key === 'Escape' && $(this).hasClass('open')) {
      // Close just this dropdown; a second Escape closes the phone nav.
      e.stopPropagation();
      closeDropdowns($(this));
      $(this).find('> .dropdown__toggle').trigger('focus');
    }
  });

  // close dropdown if user clicks outside
  $(document).on('click', (e) => {
    if (!$(e.target).closest('.dropdown').length) {
      closeDropdowns($('.dropdown'));
    }
  });
});
