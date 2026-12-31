import { ThemeId } from '../../../config/themes';

export interface IGymPhoto {
    /** An address, or the picture itself as "data:image/...". */
    url: string;
    caption: string;
}

/** Everything a client can show about their gym. Each gym has one. */
export interface IGymProfile {
    /** Short name in the address and the key that keeps the data of the gyms apart. Never changes. */
    code: string;
    name: string;
    headline: string;
    about: string;
    logo: string;
    /** The large picture at the top. */
    cover: string;
    photos: IGymPhoto[];
    features: string[];
    address: string;
    city: string;
    phone: string;
    email: string;
    instagram: string;
    facebook: string;
    hours: { days: string; time: string }[];
    theme: ThemeId;
    /** Shows the packages that are offered to new members, with their fee. */
    showPrices: boolean;
    /** Off: not in the search, and the page only offers the login. */
    isPublished: boolean;
}

/** The page as visitors get it. */
export interface IPublicGym extends IGymProfile {
    packages: { id: number; package: string; months: string; fee: number }[];
}

/** One result of the gym search. */
export type IGymCard = Pick<IGymProfile, 'code' | 'name' | 'headline' | 'logo' | 'cover' | 'address' | 'city' | 'features' | 'theme'>;

/** Sent when a visitor fills in the form. The server adds the day, the source "Website" and a call for today. */
export interface ISaveWebsiteEnquiry {
    FirstName: string;
    LastName: string;
    ContactNumber: number;
    Email: string;
    Goal: string;
    PackageId: number | null;
    Note: string;
}
