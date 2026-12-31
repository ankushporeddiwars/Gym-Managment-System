export interface MasterDPs {
    id: string;
    parentId?: string;
    displayName: string;
}

export interface Masters {
    key: string;
    values: MasterDPs[];
}

export interface MenuModel {
    menuId: number;
    displayName: string;
    route?: string;
    /** Name of a drawing in icon.component.ts */
    icon?: string;
    /** Not built yet: marked in the menu. */
    soon?: boolean;
    children?: MenuModel[]
}

export interface configurationParameterModel {
    Name?: string;
    value?: string;
    save?: string;
}