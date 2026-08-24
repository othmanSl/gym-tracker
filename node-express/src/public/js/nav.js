// Mobile navigation toggle.
// The menu is plain CSS on desktop; this only adds the "open" class that the
// mobile breakpoint uses to reveal the panel.

document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.getElementById('navToggle');
    var panel = document.getElementById('navPanel');

    // The script is loaded on every page, so bail out politely if either
    // element is missing rather than throwing.
    if (!toggle || !panel) return;

    toggle.addEventListener('click', function () {
        var isOpen = panel.classList.toggle('open');

        // Keep the button's state in sync for screen readers.
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        toggle.classList.toggle('is-open', isOpen);
    });

    // Close the menu after tapping a link, otherwise it stays open over the
    // new page on browsers that restore scroll position.
    panel.addEventListener('click', function (event) {
        if (event.target.tagName === 'A') {
            panel.classList.remove('open');
            toggle.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
        }
    });
});
