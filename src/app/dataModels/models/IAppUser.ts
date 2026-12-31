/** Somebody who can sign in. Not a member of the gym. */
export interface IAppUser {
    appUserId: number;
    userName: string;
    name: string;
    /** The person in the staff list, if there is one. */
    staffId: number | null;
    /** Sees every page and is the only one who can create users. */
    isAdmin: boolean;
    /** Pages this user can open, written as in the address: "payments", "masters/package". */
    pages: string[];
    /** The template the pages came from. */
    templateId: number | null;
    /** Switched off: cannot sign in. */
    isActive: boolean;
}

/** A named set of pages, to create the next user faster. */
export interface IAccessTemplate {
    templateId: number;
    name: string;
    pages: string[];
}

/** What the signed-in user can see. */
export interface IMyAccess {
    userName: string;
    name: string;
    isAdmin: boolean;
    pages: string[];
    /** Switched off for the whole gym in Gym Settings. */
    hiddenPages: string[];
}

export interface ISaveAppUser {
    AppUserId: number;
    UserName: string;
    Name: string;
    StaffId: number | null;
    IsAdmin: boolean;
    Pages: string[];
    TemplateId: number | null;
    IsActive: boolean;
    /** Null keeps the old one. */
    Password: string | null;
}

export interface ISaveAccessTemplate {
    TemplateId: number;
    Name: string;
    Pages: string[];
    /** Also give these pages to the users who were made with this template. */
    UpdateUsers: boolean;
}
