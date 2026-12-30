/** One membership package: a name, how long it lasts and what it costs. */
export interface IPackage {
    id: number;
    package: string;
    /** Length in months. */
    duration: number;
    /** Length as text, e.g. "3 Months". */
    months: string;
    fee: number;
    /** 1 = offered to new members, 0 = hidden. */
    isActive: number;
}
