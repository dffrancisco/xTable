export interface ixTableCreate {
    getAx: Function;
    source: (field: object | Array<any>) => void;
    sourceAdd: (field: object | Array<any>) => void;
    dataSource: (obj?: any | Object) => any;
    data: () => any[];
    getColumns: () => object;
    clear: (callback?: Function) => void;
    destroy: (callback?: Function) => void;
    load: (field?: string, callback?: Function) => void;
    closeLoad: (callback?: Function) => void;
    insertLine: (object: Object, order?: 'BOTTOM' | 'TOP', call?: Function) => void;
    sumDataField: (field: string) => number;
    getCompare: any;
    queryOpen: (field: object, call?: Function) => void;
    queryMore: (call?: Function) => void;
    querySourceAdd: (field: object | Array<any>) => void;
    exportCSV: () => void;
    exportXLS: () => void;
    filter: (filter: string | Record<string, any>, call?: (count: number) => void) => void;
    print: (params?: { headHTML?: string; addHeadHTML?: string; footerHTML?: string }) => void;
    setFilterBegin: (filterBegin: boolean) => void;
    setFilterConditional: (conditional: 'OR' | 'AND') => void;
}

export interface ixTable {
    el: string;
    source?: Array<Record<string, any>>;
    height?: string | number;
    width?: string | number;
    heightLine?: number;
    count?: boolean;
    title?: boolean;
    setfocus?: number;
    multiSelect?: boolean;
    escapeCells?: boolean;
    /** Cabeçalho/rodapé de print() é HTML confiável (não escapar). Default false. */
    printHeadHtml?: boolean;
    filterDelay?: number | false;
    export?: boolean;
    theme?: 'xt-grayV2' | 'xt-darkV2' | 'xt-opacite' | 'xt-whiteV2' | 'xt-blue';
    columns?: {
        [titleColumn: string]: {
            dataField?: string;
            width?: string | number;
            class?: string;
            left?: boolean;
            center?: boolean;
            right?: boolean;
            html?: boolean;
            render?: (value: any) => any;
            compare?: string;
            style?: string;
        };
    };
    compare?: {
        [name: string]: (row: any) => any;
    };
    onSelectLine?: (dataField: any) => void;
    click?: (dataField: any) => void;
    dblClick?: (dataField: any) => void;
    complete?: () => void;
    filter?: {
        filterBegin?: boolean;
        fields?: string[] | false;
        conditional?: 'OR' | 'AND';
        fieldByField?: {
            conditional?: 'OR' | 'AND';
        };
        concat?: {
            fields?: Array<string | number>;
            conditional?: 'OR' | 'AND';
        };
    };
    query?: {
        endScroll?: number;
        execute?: (rs: { offset: number; page: number; param: object }) => void | Promise<void>;
    };
}

export interface ixTableModule {
    create: new (param: ixTable) => ixTableCreate;
    version: number;
    setNotFound: (value: string) => void;
    getNotFound: () => string;
    getPrintHead: () => string;
    setPrintHead: (html: string) => void;
    getPrintCss: () => string;
    setPrintCss: (css: string) => void;
    setTheme: (theme: string) => void;
    changeTheme: (theme: string) => void;
}

declare const xTable: ixTableModule;
export default xTable;

/** Compatibilidade temporária de nomenclatura legada */
export type ixGrid = ixTable;
export type ixGridCreate = ixTableCreate;
export type ixGridV2Module = ixTableModule;

declare global {
    const xTable: ixTableModule;
    const xGridV2: ixTableModule;
}
