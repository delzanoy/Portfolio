// Umami (cookieless analytics). The script loads in app/layout.tsx and only
// reports on delanoy.fyi, so local development sends nothing.
//
// Clicks on plain links and buttons are tagged in markup instead:
//   data-umami-event="contact-email"  data-umami-event-book="Atomic Habits"

type EventData = Record<string, string | number | boolean>;

declare global {
    interface Window {
        umami?: { track: (event: string, data?: EventData) => void };
    }
}

export function track(event: string, data?: EventData) {
    try {
        window.umami?.track(event, data);
    } catch {
        // Analytics must never break the page.
    }
}
