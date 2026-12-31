/**
 * Texts of the login page, and the gym on receipts, messages and in the side panel.
 * name, logoUrl, address and phone are replaced after signing in by those of the gym, see src/services/gym/gym.service.ts.
 */
export interface GymSettings {
    /** Shown at the top of the login page and in the browser tab. */
    name: string;
    /** Optional logo, e.g. './assets/images/my-gym-logo.png'. Leave empty to show the name as text. */
    logoUrl: string;
    /** Large headline beside the form. */
    headline: string;
    /** Smaller line under the headline. */
    tagline: string;
    /** Title above the form. */
    welcomeText: string;
    /** true: the plate animation keeps repeating. false: it plays once and stays still. */
    loopAnimation: boolean;
    /** Printed on receipts. Leave empty to leave them out. */
    address: string;
    phone: string;
    /** Put before 10-digit phone numbers when a WhatsApp message is opened. */
    countryCode: string;
}

export const gymSettings: GymSettings = {
    name: 'Explore Gym',
    logoUrl: '',
    headline: 'Load the bar.',
    tagline: 'Sign in and pick up where you left off.',
    welcomeText: 'Welcome back',
    loopAnimation: false,
    address: '',
    phone: '',
    countryCode: '91'
};
