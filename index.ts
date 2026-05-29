import * as XLSX from 'xlsx'
import printCss from './print.css'

interface ixTableCreate {
    getAx: Function;
    source: (field: object | Array<any>) => void;
    sourceAdd: (field: object | Array<any>) => void;

    /**
     * @param obj {} | (field, value) to changer 
     * @returns value
     */
    dataSource: (obj?: any | Object) => any;
    data: () => void;
    getColumns: () => void;
    clear: (callback?: Function) => void;
    destroy: (callback?: Function) => void;
    load: (field?: string, callback?: Function) => void;
    closeLoad: (callback?: Function) => void;
    /** 
     * @param order default BOTTOM
     */
    insertLine: (object: Object, order?: 'BOTTOM' | 'TOP', call?: Function) => void;
    sumDataField: (field: string) => void;
    getCompare: any;
    queryOpen: (field: object, call?: Function) => void;
    queryMore: (call?: Function) => void;
    querySourceAdd: (field: object) => void;
    exportCSV: () => void;
    exportXLS: () => void;
    filter: Function;
    print: (params?: { headHTML?: string; addHeadHTML?: string; footerHTML?: string }) => void;
    setFilterBegin: Function;
    setFilterConditional: Function;
}

interface ixTable {
    el: string;
    height?: string | number;
    width?: string | number;
    heightLine?: number;
    count?: boolean;
    title?: boolean;
    // setfocus?: number,
    // multiSelect?: boolean;
    /** Escapa HTML nas células. Default true. Use false para compatibilidade legada. */
    escapeCells?: boolean;
    /** Cabeçalho/rodapé de print() é HTML confiável (não escapar). Default false. */
    printHeadHtml?: boolean;
    /** Atraso em ms antes de executar filter() (ex.: 300). Default false = imediato. */
    filterDelay?: number | false;
    export?: boolean;
    theme?: "xt-grayV2" | "xt-darkV2" | "xt-opacite" | "xt-whiteV2" | "xt-blue";
    columns?: {
        [titleColumn: string]: {
            dataField?: string,
            width?: string | number,
            left?: boolean,
            center?: boolean,
            right?: boolean,
            /** true = compare/render pode retornar HTML (ex.: img). Default false. */
            html?: boolean,
            render?: Function,
            compare?: string,
            style?: string
        }
    },
    compare?: {
        [name: string]: (dataField: any) => void;
    };
    filter?: {
        filterBegin?: boolean
        fieldByField?: {
            conditional?: "OR" | "AND"
        }
        concat?: {
            fields?: Array<string | number>,
            conditional?: "OR" | "AND"
        }
    };
    query?: {
        endScroll?: number;
        execute: (rs: { offset: number, page: number, param: object }) => void
    };

}

export default (function xTableModule() {
    const version = 2.3;
    let notFound = 'Nada Localizado'
    let defaultTheme = 'xt-grayV2'
    let printHead = '';
    let extraPrintCss = '';

    function escapeHtml(value) {
        if (value == null) return ''
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
    }

    function create(param: ixTable) {

        let argDefault = {
            source: [],
            filter: {
                filterBegin: false, //quando true ele pesquisa igual a palavra
                fields: false,
                conditional: 'OR'
            },
            columns: {},
            compare: {},
            heightLine: false,
            height: '100%',
            width: 'default',
            render: {},
            theme: defaultTheme,
            query: {
                endScroll: 0.1,
                execute: false,
            },
            afterSearch: false,
            complete: false,
            count: false,
            title: true,
            escapeCells: true,
            printHeadHtml: false,
            filterDelay: false,
            export: true
        };

        param = Object.assign({}, param);

        param.filter = Object.assign(argDefault.filter, param.filter)
        param.query = Object.assign(argDefault.query, param.query)

        let ax = {
            arg: {
                source: [],
                query: <any>null,
                columns: [],
                compare: <any>{},
                escapeCells: true,
                printHeadHtml: false,
                filterDelay: false,
                export: true,
            },
            idElment: '',
            element: <HTMLElement>{},
            gridTitle: <HTMLElement>{},
            gridContent: <HTMLElement>{},
            gridBody: <HTMLElement>{},
            // elementSideBySide: {},
            widthAll: 0,
            columnsAutoCreate: <any>[],
            tabindex: 0,
            page: 1,
            divLoad: null,
            controlScroll: true,
            queryLoading: false,
            queryComplete: false,
            paramQuery: false,
            filterControl: false,
            filterTimer: <any>null,
            sourceBase: <any>[],
            destroyed: false,


            constructor() {

                this.element = this.arg.el.tagName == 'DIV' ? this.arg.el : document.querySelector(this.arg.el)
                this.idElment = this.element.id
                this.element.classList.add("xTable-main");
                this.element.classList.add(this.arg.theme ? this.arg.theme : defaultTheme);

                // let pxHeight = this.arg.height.toString().indexOf('%') > 0 ? '' : 'px'
                let pxHeight = this.arg.height.toString().indexOf('%') > 0 ? '' : this.arg.height.toString().indexOf('px') > 0 ? '' : 'px'
                let pxWidth = this.arg.width.toString().indexOf('%') > 0 ? '' : this.arg.width.toString().indexOf('px') > 0 ? '' : 'px'
                this.element.style.height = this.arg.height != '100%' ? this.arg.height + pxHeight : this.arg.height
                if (this.arg.width != 'default') this.element.style.width = this.arg.width + pxWidth

                if (this.arg.export !== false) {
                    const toolbar = this.createExportControls()
                    this.element.appendChild(toolbar)
                }

                this.element.appendChild(this.createTitle())
                this.element.appendChild(this.setContent())

                if (this.arg.complete)
                    this.arg.complete()


            },
            createExportControls() {
                const toolbar = document.createElement('div')
                toolbar.classList.add('xTable-export-toolbar')

                const btnCSV = document.createElement('button')
                btnCSV.type = 'button'
                btnCSV.classList.add('xTable-export-btn', 'xTable-export-csv')
                btnCSV.setAttribute('aria-label', 'Exportar CSV')
                btnCSV.title = 'Exportar CSV'
                btnCSV.addEventListener('click', () => this.exportCSV())

                const btnXLS = document.createElement('button')
                btnXLS.type = 'button'
                btnXLS.classList.add('xTable-export-btn', 'xTable-export-xls')
                btnXLS.setAttribute('aria-label', 'Exportar XLS')
                btnXLS.title = 'Exportar XLS'
                btnXLS.addEventListener('click', () => this.exportXLS())

                toolbar.appendChild(btnCSV)
                toolbar.appendChild(btnXLS)

                return toolbar
            },

            createTitle() {
                this.gridTitle = document.createElement("table")
                this.gridTitle.classList.add('xTable-title', 'xTable-title')
                this.gridTitle.classList.add('xTable-table')
                const thead = document.createElement('thead')
                const row = document.createElement('tr')
                row.classList.add('xTable-row', 'xTable-row')
                thead.appendChild(row)
                this.gridTitle.appendChild(thead)

                if (Object.keys(this.arg.columns).length > 0) {
                    this.checkWidthColumns();
                    this.widthAll = Object.values(this.arg.columns).reduce((total: number, b: any) => total + parseInt(b.width), 0);
                    this.setColumnsTitle(this.arg.columns);
                } else
                    this.setColumnsTitle({ '-': { dataField: '-', width: '100%' } });

                return this.gridTitle;
            },

            setTitle(source) {

                if (Object.keys(this.arg.columns).length == 0) {
                    const row = this.gridTitle.querySelector('.xTable-row')
                    while (row.firstChild) row.removeChild(row.firstChild)
                    this.columnsAutoCreate = [];
                    this.autoColumns(source)
                    this.widthAll = Object.values(this.columnsAutoCreate).reduce((total: number, b: any) => total + parseInt(b.width), 0);
                    this.setColumnsTitle(this.columnsAutoCreate);
                }

            },

            setColumnsTitle(columns) {

                if (this.arg.title == false)
                    return

                for (let id in columns) {
                    let col = document.createElement("th")
                    let label = document.createElement("label")
                    let span = document.createElement("span")
                    let resize = document.createElement("div")
                    resize.classList.add('siz')

                    col.setAttribute('name', columns[id].dataField)
                    col.classList.add('xTable-col', 'xTable-col')
                    col.style.width = columns[id].width
                    this.applyColumnAlign(columns[id], col)

                    if (columns[id].dataField == '_count_')
                        span.innerHTML = '&nbsp;'
                    else
                        if (this.widthAll > 100)
                            span.innerHTML = columns[id].dataField
                        else
                            span.innerHTML = id

                    col.appendChild(span)
                    col.appendChild(resize)
                    col.appendChild(label)

                    this.gridTitle.querySelector('.xTable-row').appendChild(col)

                    col.addEventListener('click', () => { this.orderByGrid(columns[id].dataField, col) })

                    this.resizeTitle(resize)
                }

                if (this.widthAll > 100)
                    this.gridTitle.lastChild.style.marginRight = '0px'
                // this.gridTitle.lastChild.style.paddingRight = '3px'

                this.orderByGrid();

            },

            setContent() {
                this.gridContent = document.createElement("div")
                this.gridContent.classList.add('xTable-content', 'xTable-content')
                const table = document.createElement('table')
                table.classList.add('xTable-table')
                const tbody = document.createElement('tbody')
                table.appendChild(tbody)
                this.gridBody = tbody
                this.gridContent.appendChild(table)

                // this.gridContent.style.width = `${this.widthAll}%`

                if (this.arg.query.execute)
                    this.gridContent.addEventListener('scroll', this.eventListenerScroll)

                if (this.arg.dblClick)
                    this.gridContent.addEventListener('dblclick', () => {
                        this.arg.dblClick(this.sourceSelect);
                    })

                if (this.arg.click)
                    this.gridContent.addEventListener('click', () => {
                        this.arg.click(this.sourceSelect);
                    })


                return this.gridContent;
            },

            source(sourceData) {

                // this.onEvent.removeEventListenerAndRemoveElement()

                if (this.filterControl == false)
                    this.arg.source = [];

                while (this.gridBody.firstChild)
                    this.gridBody.removeChild(this.gridBody.firstChild)

                const nav = this.gridContent.querySelector('nav')
                if (nav) nav.remove()

                this.setTitle(sourceData)

                this.tabindex = 0
                // this.indexSelect = 0
                this.page = 1
                // this.sourceSelect = false
                this.gridContent.scrollTop = 0

                let items = Array.isArray(sourceData) ? sourceData : Object.keys(sourceData).map((k) => sourceData[k])
                if (this.filterControl == false)
                    this.sourceBase = items.slice()

                if (items.length > 200) {
                    this.load('Carregando...')
                    let pos = 0
                    const chunkSize = 100
                    const axSelf = this
                    const next = () => {
                        const chunk = items.slice(pos, pos + chunkSize)
                        pos += chunkSize
                        axSelf.createLine(chunk, 'BOTTOM', pos >= items.length)
                        if (pos < items.length)
                            requestAnimationFrame(next)
                        else
                            axSelf.afterSourceLayout()
                    }
                    requestAnimationFrame(next)
                } else {
                    this.createLine(sourceData)
                    this.afterSourceLayout()
                }

            },

            afterSourceLayout() {

                if (this.widthAll > 100) {
                    this.element.style.overflow = 'auto'
                    this.element.scrollTop = 0
                    this.element.scrollLeft = 0
                    this.gridContent.style.overflowY = 'unset';
                    this.gridContent.style.width = `${this.widthAll}%`
                    this.gridTitle.style.width = `${this.widthAll}%`
                    if (this.arg.query.execute)
                        this.element.addEventListener('scroll', this.eventListenerScroll)
                }

                // if (this.arg.setfocus)
                //     this.focus(this.arg.setfocus - 1)

            },

            checkWidthColumns() {
                let valPercente = 0;
                let qtoColumn = 0;

                if (this.arg.count) {
                    let obj = {};
                    obj['_count_'] = { dataField: '_count_', width: '4%' }
                    this.arg.columns = Object.assign(obj, this.arg.columns)
                }


                for (let i in this.arg.columns) {
                    // if (this.arg.count)
                    //     this.arg.columns.push({ dataField: '_count_', width: '4%' });

                    // console.log(this.arg.columns);
                    if (this.arg.columns[i].width == undefined)
                        qtoColumn++;
                    let wd = this.arg.columns[i].width != undefined ? parseInt(this.arg.columns[i].width) : 0;
                    valPercente += wd;
                    // console.log(valPercente);
                }

                if (qtoColumn != 0)
                    for (let i in this.arg.columns) {
                        if (this.arg.columns[i].width == undefined)
                            // this.arg.columns[i].width = ((100 - valPercente) / qtoColumn).toFixed(2) + '%';
                            this.arg.columns[i].width = ((100 - valPercente) / qtoColumn) + '%';
                    }

            },

            autoColumns(source) {
                if (this.arg.count)
                    this.columnsAutoCreate.push({ dataField: '_count_', width: '4%' });

                if (source[0] != undefined) {
                    let wid = 100 / Object.keys(source[0]).length;
                    for (let i in source[0]) {
                        let lengthString = source[0][i].length == undefined ? wid : (source[0][i].trim().length * 85 / 100)
                        // wid = wid < 15 ? 20 : wid
                        // lengthString = lengthString * 85/100  
                        this.columnsAutoCreate.push({ dataField: i, width: lengthString + '%' });
                    }
                }

            },

            setCompare(col, source) {

                if (col.compare) {
                    let _source = { ...source }
                    // source.value = source[col.dataField]
                    _source.value = _source[col.dataField]
                    let value = this.arg.compare[col.compare](_source)

                    if (value == undefined)
                        return false
                    else
                        //    return this.arg.compare[col.compare](_source)
                        return value
                }
            },

            createLine(source: Object | Array<any>, order?: any, finish: boolean = true) {
                if (order == undefined)
                    order = 'BOTTOM'

                let col;
                if (Object.keys(this.arg.columns).length > 0)
                    col = this.arg.columns
                else
                    col = this.columnsAutoCreate

                let fragment = document.createDocumentFragment()
                let rows = []

                for (let i in source) {
                    this.arg.source[this.tabindex] = source[i]

                    let div = document.createElement('tr');
                    div.classList.add('xTable-row', 'xTable-row')

                    if (this.arg.heightLine)
                        div.style.height = `${this.arg.heightLine}px`

                    div.setAttribute('tabindex', this.tabindex)
                    this.tabindex++

                    if (this.arg.count)
                        source[i]._count_ = this.tabindex

                    for (let c in col) {
                        let divCol = document.createElement('td')
                        let value = this.formatColumnValue(col[c], source[i], source[i][col[c].dataField])

                        if (this.arg.count)
                            if (col[c].dataField == '_count_')
                                value = `<span style="width:100%;text-align: center;opacity: 0.5;">${value}</span>`

                        divCol.classList.add('xTable-col', 'xTable-col')
                        divCol.style.width = col[c].width
                        divCol.setAttribute('name', col[c].dataField)
                        this.applyColumnAlign(col[c], divCol)
                        divCol.innerHTML = value
                        div.appendChild(divCol)
                    }

                    rows.push(div)
                    // this.onEvent.setEventListener(div)

                    if (this.arg.count)
                        delete source[i]._count_

                }

                if (order.toUpperCase() == 'TOP') {
                    for (let r = rows.length - 1; r >= 0; r--)
                        fragment.appendChild(rows[r])
                    this.gridBody.insertBefore(fragment, this.gridBody.firstChild)
                } else {
                    for (let r = 0; r < rows.length; r++)
                        fragment.appendChild(rows[r])
                    this.gridBody.appendChild(fragment)
                }

                if (Object.keys(source).length > 0) {
                    let nav = this.gridContent.querySelector('nav')
                    if (nav) nav.remove()
                    if (this.arg.query.execute) {
                        this.controlScroll = true
                        this.queryComplete = false
                        this.queryLoading = false
                    }
                } else if (finish && this.arg.query.execute) {
                    this.controlScroll = false
                    this.queryComplete = true
                    this.queryLoading = false
                } else if (finish && Object.keys(this.arg.source).length == 0) {
                    if (!this.gridContent.querySelector('nav')) {
                        let nav = document.createElement('nav')
                        nav.textContent = notFound
                        this.gridContent.appendChild(nav)
                    }
                }

                if (finish) {
                    this.closeLoad()
                    this.loadMore(false)
                }
            },

            applyColumnAlign(col, cell: HTMLElement) {
                if (col.left) cell.style.textAlign = 'left'
                else if (col.center) cell.style.textAlign = 'center'
                else if (col.right) cell.style.textAlign = 'right'
            },

            elementSpanConfig(col, value) {
                let span = document.createElement('span')
                if (col.style || col.class || col.left || col.center || col.right) {
                    if (col.style) (span as HTMLElement).style.cssText = String(col.style)
                    span.style.width = '100%'
                    span.style.display = 'block'
                    if (col.class) col.class.split(' ').forEach((e) => span.classList.add(e))
                    if (col.left) span.style.textAlign = 'left'
                    if (col.center) span.style.textAlign = 'center'
                    if (col.right) span.style.textAlign = 'right'
                    if (col.html === true)
                        span.innerHTML = value == null ? '' : String(value)
                    else
                        span.textContent = value == null ? '' : String(value)
                    return span.outerHTML
                }

                return value
            },

            secureCellValue(col, value) {
                if (col.dataField == '_count_') return value
                if (this.arg.escapeCells === false || col.html === true) return value
                return escapeHtml(value)
            },

            formatColumnValue(col, row, rawValue) {
                let value = rawValue
                let compare = this.setCompare(col, row)
                if (compare) value = compare
                if (col.render) value = col.render(value)
                value = this.secureCellValue(col, value)
                return this.elementSpanConfig(col, value)
            },

            // dataSource(field: string | Object, value?: any) {

            //     // console.log(field);

            //     if (typeof field == 'string') {

            //         if (field != undefined && value != undefined) {
            //             let cell = this.gridContent.querySelector('[tabindex="' + this.indexSelect + '"]').querySelector('[name="' + field + '"]')
            //             let columns = Object.keys(this.arg.columns).length > 0 ? this.arg.columns : this.columnsAutoCreate;

            //             // console.log(columns);

            //             for (let i in columns) {

            //                 // console.log(ax.sourceSelect[field]);

            //                 // if (ax.sourceSelect[field]) {
            //                 //     console.log(ax.sourceSelect, field, value);

            //                 // }


            //                 // if (columns[i].dataField == field) {

            //                     // ax.sourceSelect[field] = value;

            //                     // value = this.formatColumnValue(columns[i], ax.sourceSelect, value)
            //                 // }
            //             }

            //             if (cell) cell.innerHTML = value
            //         }
            //         /*get o valor do field solicitado*/
            //         // if (field != undefined && value == undefined)
            //         //     return ax.sourceSelect[field];
            //     }

            //     if (typeof field == 'object' && Object.keys(field).length > 0) {

            //         // console.log('sdfasdf');

            //         let columns = Object.keys(this.arg.columns).length > 0 ? this.arg.columns : this.columnsAutoCreate;
            //         let linha = this.gridContent.querySelector('[tabindex="' + this.indexSelect + '"]')
            //         let cell;
            //         for (let x in field) {
            //             let _field = x
            //             let _value = field[x]
            //             cell = linha.querySelector('[name="' + _field + '"]')

            //             // if (ax.sourceSelect[_field] != undefined)
            //             //     ax.sourceSelect[_field] = _value;

            //             // console.log(ax.sourceSelect);

            //             // for (let i in columns) {
            //             //     if (columns[i].dataField == _field) {
            //             //         _value = this.formatColumnValue(columns[i], ax.sourceSelect, _value)
            //             //     }
            //             // }
            //             if (cell) cell.innerHTML = _value
            //         }
            //     }

            //     if (typeof field == 'object' && Object.keys(field).length == 0) {
            //         let columns = Object.keys(this.arg.columns).length > 0 ? this.arg.columns : this.columnsAutoCreate;

            //         // for (let i in columns) {
            //         //     // console.log();
            //         //     if (typeof ax.sourceSelect[columns[i].dataField] == 'string')
            //         //         ax.sourceSelect[columns[i].dataField] = '';
            //         // }
            //     }

            //     return ax.sourceSelect

            // },
            eventListenerScroll(e) {
                let target = e.currentTarget
                let h = target.scrollHeight - (target.scrollHeight * ax.arg.query.endScroll)

                if (ax.controlScroll && !ax.queryLoading && !ax.queryComplete)
                    if ((target.offsetHeight + target.scrollTop >= h)) {
                        ax.queryLoading = true
                        ax.loadMore()
                        ax.page++;
                        ax.controlScroll = false
                        ax.arg.query.execute({ offset: ax.tabindex, page: ax.page, param: ax.paramQuery })
                    }
            },
            // focus(numLine) {

            //     if (this.gridDisable)
            //         return false

            //     if (!this.arg.source || !this.arg.source.length)
            //         return false

            //     let line = numLine != undefined ? numLine : this.indexSelect
            //     let el = this.gridContent.querySelector('[tabindex="' + line + '"]')
            //     if (el) el.focus()

            //     return false

            // },
            // disable(call) {
            //     this.onEvent.divDisable[0] = document.createElement('div')
            //     // this.onEvent.divDisable[1] = document.createElement('div')
            //     this.onEvent.divDisable[0].classList.add('xTable-disable')
            //     // this.onEvent.divDisable[1].classList.add('xTable-disable')

            //     this.onEvent.removeEventListener()

            //     if (this.widthAll > 100)
            //         this.element.style.overflow = 'hidden'

            //     // this.gridContent.insertBefore(this.onEvent.divDisable[0], this.gridContent.firstChild)
            //     // this.gridTitle.insertBefore(this.onEvent.divDisable[1], this.gridTitle.firstChild)

            //     this.element.insertBefore(this.onEvent.divDisable[0], this.element.firstChild)

            //     this.gridDisable = true

            //     call && call()

            // },
            // enable(call) {
            //     if (this.onEvent.divDisable[0]) {
            //         this.onEvent.divDisable[0].remove()
            //         // this.onEvent.divDisable[1].remove()

            //         this.onEvent.setEventListenerAll()

            //         if (this.widthAll > 100)
            //             this.element.style.overflow = 'auto'

            //         this.gridDisable = false

            //         call && call()
            //     }
            // },
            clear(call) {
                this.filterControl = false
                this.arg.source = []
                this.sourceBase = []
                this.sourceSelect = false
                this.tabindex = 0
                this.page = 1
                this.queryComplete = false
                this.queryLoading = false
                this.controlScroll = true
                this.paramQuery = false

                while (this.gridBody.firstChild)
                    this.gridBody.removeChild(this.gridBody.firstChild)

                const nav = this.gridContent.querySelector('nav')
                if (nav) nav.remove()

                this.gridContent.scrollTop = 0
                this.loadMore(false)
                this.closeLoad()

                call && call()
            },
            destroy(call) {
                if (this.destroyed) {
                    call && call()
                    return
                }

                clearTimeout(this.filterTimer)
                this.filterTimer = null

                if (this.gridContent)
                    this.gridContent.removeEventListener('scroll', this.eventListenerScroll)

                if (this.element)
                    this.element.removeEventListener('scroll', this.eventListenerScroll)

                this.loadMore(false)
                this.closeLoad()

                this.arg.source = []
                this.sourceBase = []
                this.sourceSelect = false
                this.queryComplete = true
                this.queryLoading = false
                this.paramQuery = false

                if (this.element) {
                    const theme = this.arg.theme ? this.arg.theme : defaultTheme
                    this.element.classList.remove('xTable-main', theme)
                    this.element.innerHTML = ''
                    this.element.style.height = ''
                    this.element.style.width = ''
                    this.element.style.overflow = ''
                }

                this.destroyed = true
                this.gridTitle = null
                this.gridContent = null
                this.gridBody = null
                this.element = null

                call && call()
            },
            loadMore(open = true) {
                if (open) {
                    this.divLoadMore = document.createElement('div')
                    this.divLoadMore.classList.add('xTable-load-search', 'xTable-load-search')
                    this.divLoadMore.innerHTML = '<i class="fa fa-spinner fa-pulse fa-fw fa-lg"></i> Carregando'

                    this.element.insertBefore(this.divLoadMore, this.element.firstChild)
                } else {
                    if (this.divLoadMore)
                        this.divLoadMore.remove()
                }
            },
            load(text, call) {

                if (text == undefined)
                    text = 'Carregando . . .';
                this.divLoad = document.createElement('div')
                this.divLoad.classList.add('xTable-load', 'xTable-load')
                this.divLoad.innerHTML = '<i class="fa fa-spinner fa-pulse fa-fw fa-lg"></i> ' + escapeHtml(text);

                this.element.insertBefore(this.divLoad, this.element.firstChild)

                call && call()
            },
            closeLoad(call) {
                if (this.divLoad)
                    this.divLoad.remove()
                call && call()
            },
            // getIndex() {
            //     return this.indexSelect
            // },
            // deleteLine(index) {

            //     // forDeleteSearch = true;

            //     index = index == undefined ? this.indexSelect : index;

            //     if (!index)
            //         return

            //     let del = this.arg.source[index]
            //     delete this.arg.source[index];
            //     //  let indexOld = index;
            //     let target = this.gridContent.querySelector('[tabindex="' + index + '"]');

            //     if (target.nextSibling)
            //         target.nextSibling.focus()
            //     else
            //         if (target.previousSibling)
            //             target.previousSibling.focus()

            //     this.onEvent.removeEventListenerElement(target)

            //     target.classList.add('xTable-deleteLine');
            //     setTimeout(() => {
            //         target.remove()
            //     }, 500);


            //     return del;
            // },
            insertLine(param, order, call) {

                if (param[0] == undefined) {
                    param = [param];
                }

                if (this.filterControl == false)
                    this.sourceBase = this.sourceBase.concat(param)

                this.createLine(param, order)

                setTimeout(() => {
                    this.focus(this.tabindex - 1)
                }, 100);


                if (call != undefined)
                    call();

                return param;

            },
            sumDataField(dataField) {
                return Object.values(this.arg.source).reduce((sum: number, field) => sum + parseFloat(field[dataField]), 0);
            },
            querySourceAdd(source) {
                let empty = !source || (Array.isArray(source) ? source.length === 0 : Object.keys(source).length === 0)
                if (empty) {
                    if (this.tabindex == 0)
                        this.source([])
                    this.controlScroll = false
                    this.queryComplete = true
                    this.queryLoading = false
                    this.loadMore(false)
                    this.closeLoad()
                    return
                }

                if (this.tabindex == 0)
                    this.source(source)
                else {
                    this.sourceBase = this.sourceBase.concat(source)
                    this.createLine(source)
                }
            },

            async queryOpen(param, call) {
                this.paramQuery = param
                this.tabindex = 0
                this.page = 1
                this.queryComplete = false
                this.queryLoading = true
                this.controlScroll = false
                await this.arg.query.execute({ offset: this.tabindex, page: this.page, param: param })
                call && call()
            },
            async queryMore(call?: Function) {
                if (!this.arg.query.execute) return
                if (this.queryLoading || this.queryComplete) return

                this.queryLoading = true
                this.loadMore()
                this.page++
                this.controlScroll = false
                await this.arg.query.execute({ offset: this.tabindex, page: this.page, param: this.paramQuery || {} })
                call && call()
            },
            getExportData() {
                const columns = Object.keys(this.arg.columns).length > 0 ? this.arg.columns : this.columnsAutoCreate
                const entries = Object.entries(columns)
                const dataFields = entries
                    .map(([_, cfg]: any) => cfg?.dataField)
                    .filter((field) => field && field !== '_count_')

                const titlesByField = {}
                entries.forEach(([title, cfg]: any) => {
                    if (cfg?.dataField && cfg.dataField !== '_count_') {
                        titlesByField[cfg.dataField] = title
                    }
                })

                const rows = Object.values(this.arg.source || {}).map((row: any) => {
                    const normalizedRow = {}
                    dataFields.forEach((field) => {
                        normalizedRow[titlesByField[field] || field] = row?.[field] ?? ''
                    })
                    return normalizedRow
                })

                return rows
            },
            getExportFileName(ext: string) {
                const now = new Date().toISOString().replace(/[:.]/g, '-')
                return `xTable-export-${now}.${ext}`
            },
            exportCSV() {
                const rows = this.getExportData()
                const worksheet = XLSX.utils.json_to_sheet(rows)
                const csv = XLSX.utils.sheet_to_csv(worksheet)
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                const link = document.createElement('a')
                link.href = URL.createObjectURL(blob)
                link.download = this.getExportFileName('csv')
                link.click()
                URL.revokeObjectURL(link.href)
            },
            exportXLS() {
                const rows = this.getExportData()
                const worksheet = XLSX.utils.json_to_sheet(rows)
                const workbook = XLSX.utils.book_new()
                XLSX.utils.book_append_sheet(workbook, worksheet, 'Relatorio')
                XLSX.writeFile(workbook, this.getExportFileName('xlsx'))
            },
            resizeTitle(resizers) {
                let fieldTitle
                let listContent
                let text
                let width

                resizers.addEventListener('mousedown', function (e) {

                    fieldTitle = ax.gridTitle.querySelector('[name="' + this.parentElement.getAttribute('name') + '"]')

                    text = ax.gridTitle.querySelector('[name="' + this.parentElement.getAttribute('name') + '"]').querySelector('span').innerHTML

                    listContent = Array.from(ax.gridContent.querySelectorAll('[name="' + this.parentElement.getAttribute('name') + '"]')) as HTMLElement[]

                    ax.gridTitle.style.cursor = 'col-resize'
                    document.querySelector('html').style.cursor = 'col-resize'

                    e.preventDefault()
                    window.addEventListener('mousemove', resize)
                    window.addEventListener('mouseup', stopResize)
                })

                // eslint-disable-next-line no-inner-declarations
                function resize(e) {
                    width = e.pageX - fieldTitle.getBoundingClientRect().left + 'px'
                    fieldTitle.style.width = width
                    for (let i in listContent) listContent[i].style.width = width
                }

                // eslint-disable-next-line no-inner-declarations
                function stopResize() {

                    let dataField = fieldTitle.getAttribute('name')

                    if (Object.keys(ax.arg.columns).length > 0) {
                        for (let id in ax.arg.columns) {
                            if (ax.arg.columns[id].dataField == dataField)
                                ax.arg.columns[id].width = width
                        }
                    } else {
                        for (let i in ax.columnsAutoCreate) {
                            if (ax.columnsAutoCreate[i].dataField == dataField)
                                ax.columnsAutoCreate[i].width = width
                        }
                    }

                    document.querySelector('html').style.cursor = 'default'
                    ax.gridTitle.style.cursor = "default";
                    window.removeEventListener('mousemove', resize)
                }
            },
            orderByGrid(field, col) {
                if (field == undefined) return

                let label = col.querySelector('label');
                let order = label.getAttribute('order');

                if (field == '_count_') return

                if (order == 'asc') {
                    label.removeAttribute('order')
                    label.classList.remove('xGridV2Asc')
                    label.classList.remove('xGridV2Desc')
                    label.classList.remove('xTableAsc')
                    label.classList.remove('xTableDesc')
                }

                this.gridTitle.querySelectorAll('label').forEach(el => {
                    el.classList.remove('xGridV2Asc')
                    el.classList.remove('xGridV2Desc')
                    el.classList.remove('xTableAsc')
                    el.classList.remove('xTableDesc')
                    el.removeAttribute('order')
                })

                let newArray = this.arg.source.sort(function (a, b) {

                    if (a[field] == null || a[field] == undefined)
                        a[field] = ''
                    if (b[field] == null || b[field] == undefined)
                        b[field] = ''


                    if (order == undefined) {
                        try {
                            return a[field].localeCompare(b[field], undefined, { numeric: true, sensitivity: 'base' })
                        } catch (error) {
                            return (a[field] > b[field]) ? 1 : (a[field] == b[field]) ? ((a[field].size > b[field].size) ? 1 : -1) : -1;
                        }
                    }
                    if (order == 'asc')
                        try {
                            return b[field].localeCompare(a[field], undefined, { numeric: true, sensitivity: 'base' })
                        } catch (error) {
                            return (a[field] < b[field]) ? 1 : (a[field] == b[field]) ? ((a[field].size < b[field].size) ? 1 : -1) : -1;
                        }
                })


                if (order == undefined) {
                    label.setAttribute('order', 'asc')
                    label.classList.add('xGridV2Asc')
                    label.classList.add('xTableAsc')
                }

                if (order == 'asc') {
                    label.setAttribute('order', 'desc')
                    label.classList.add('xGridV2Desc')
                    label.classList.add('xTableDesc')
                }

                this.source(newArray)

            },
            showNotFound() {
                this.onEvent.removeEventListenerAndRemoveElement()
                const oldNav = this.gridContent.querySelector('nav')
                if (oldNav) oldNav.remove()
                let nav = document.createElement('nav')
                nav.textContent = notFound
                this.gridContent.appendChild(nav)
            },

            runFilter(filter, call) {

                this.filterControl = true;
                let newData
                const filterSource = (Array.isArray(this.sourceBase) && this.sourceBase.length > 0)
                    ? this.sourceBase
                    : Object.values(this.arg.source)

                if (typeof (filter) == 'string') {

                    filter = filter.trim().split(' ');

                    newData = filterSource.filter((el) => {
                        let concat = '';

                        let filterFields = this.arg.filter.fields
                        if (!filterFields)
                            filterFields = Object.keys(el)

                        filterFields.forEach((ln) => {
                            concat += el[ln] + ' ';
                        })

                        let retorno = 0;

                        filter.forEach(ln => {
                            if (this.arg.filter.filterBegin)
                                if (concat.toString().toUpperCase().indexOf(ln.toUpperCase()) == 0)
                                    retorno++;

                            if (!this.arg.filter.filterBegin)
                                if (concat.toString().toUpperCase().indexOf(ln.toUpperCase()) > -1)
                                    retorno++;
                        })

                        if (this.arg.filter.conditional == 'AND')
                            if (filter.length == retorno)
                                return true

                        if (this.arg.filter.conditional == 'OR')
                            if (retorno > 0)
                                return true

                    });
                } else
                    if (typeof (filter) == 'object') {

                        newData = filterSource.filter((el) => {

                            let retorno = 0;

                            for (let i in filter) {

                                let field = i;
                                let value = filter[i].toString().toUpperCase();

                                if (el[field] == undefined)
                                    continue

                                if (this.arg.filter.filterBegin)
                                    if (el[field].toString().toUpperCase().indexOf(value) == 0)
                                        retorno++;

                                if (!this.arg.filter.filterBegin)
                                    if (el[field].toString().toUpperCase().indexOf(value) > -1)
                                        retorno++;
                            }

                            if (this.arg.filter.conditional == 'AND')
                                if (Object.keys(filter).length == retorno)
                                    return true

                            if (this.arg.filter.conditional == 'OR')
                                if (retorno > 0)
                                    return true
                        });

                    }

                if (!newData || newData.length === 0) {
                    this.tabindex = 0
                    this.indexSelect = 0
                    this.sourceSelect = false
                    this.showNotFound()
                    call && call(0)
                    this.filterControl = false
                    return
                }

                this.source(newData)
                call && call(newData.length)

                this.filterControl = false;

            },

            filter(filter, call) {

                if (this.arg.filterDelay > 0) {
                    clearTimeout(this.filterTimer)
                    this.filterTimer = setTimeout(() => this.runFilter(filter, call), this.arg.filterDelay)
                    return
                }

                this.runFilter(filter, call)

            },
            setFilterBegin(filterBegin) {
                this.arg.filter.filterBegin = filterBegin
            },
            setFilterConditional(conditional) {
                this.arg.filter.conditional = conditional
            },
            print({ headHTML = '', addHeadHTML = '', footerHTML = '' }: { headHTML?: string; addHeadHTML?: string; footerHTML?: string } = {}) {
                let iframe = <HTMLIFrameElement | any>document.createElement('iframe');
                iframe.setAttribute('name', 'iframe')
                iframe.style = 'position:absolute; top:-100000px;'
                document.querySelector('body').appendChild(iframe);
                let frameDoc = iframe.contentWindow ? iframe.contentWindow :
                    iframe.contentDocument.document ? iframe.contentDocument.document :
                        iframe.contentDocument;
                frameDoc.document.open();
                frameDoc.document.write('<html><head><title>Impressão de Documento</title>');
                frameDoc.document.write(`<style>
                *{box-sizing:border-box;}
                body{
                    background:#fff;
                    color:#000;
                    margin:0;
                    padding:8px;
                    font:9pt Arial, Helvetica, sans-serif;
                }
                ${printCss}
                ${extraPrintCss}
                </style>`);
                frameDoc.document.write('</head>');
                frameDoc.document.write('<body>');

                if (headHTML != '')
                    frameDoc.document.write(this.arg.printHeadHtml ? headHTML : escapeHtml(headHTML));
                else
                    frameDoc.document.write(printHead);

                if (addHeadHTML != '')
                    frameDoc.document.write(this.arg.printHeadHtml ? addHeadHTML : escapeHtml(addHeadHTML));

                frameDoc.document.write(`<div class="xTable-main xt-print">${ax.element.innerHTML.trim()}</div>`);

                if (footerHTML != '')
                    frameDoc.document.write(this.arg.printHeadHtml ? footerHTML : escapeHtml(footerHTML));

                frameDoc.document.write('</body></html>');

                frameDoc.document.close();

                setTimeout(function () {
                    window.frames["iframe"].focus();
                    window.frames["iframe"].print();
                    iframe.remove();
                }, 300);
            },
        }

        ax.arg = Object.assign(argDefault, param);

        ax.constructor();

        this.getAx = () => ax

        this.source = (source) => ax.source(source)

        this.sourceAdd = (source) => ax.createLine(source)

        // this.dataSource = (field, value) => ax.dataSource(field, value)

        this.data = () => ax.arg.source

        this.getColumns = () => Object.keys(ax.arg.columns).length > 0 ? ax.arg.columns : ax.columnsAutoCreate

        this.clear = (call) => ax.clear(call)

        this.destroy = (call) => ax.destroy(call)

        this.load = (text, call) => ax.load(text, call)

        this.closeLoad = (call) => ax.closeLoad(call)

        this.insertLine = (param, order, call) => ax.insertLine(param, order, call)

        this.sumDataField = (dataField) => ax.sumDataField(dataField)

        this.getCompare = ax.arg.compare

        this.queryOpen = (param, call) => ax.queryOpen(param, call)

        this.queryMore = (call) => ax.queryMore(call)

        this.querySourceAdd = (source) => ax.querySourceAdd(source)

        this.exportCSV = () => ax.exportCSV()

        this.exportXLS = () => ax.exportXLS()

        this.filter = (filter, call) => ax.filter(filter, call)

        this.print = (params) => ax.print(params)

        this.setFilterBegin = (filterBegin) => ax.setFilterBegin(filterBegin)

        this.setFilterConditional = (conditional) => ax.setFilterConditional(conditional)

    }

    function changeTheme(_theme) {
        defaultTheme = _theme;
        const themeClasses = ['xt-grayV2', 'xt-darkV2', 'xt-opacite', 'xt-whiteV2', 'xt-blue']
        document.querySelectorAll('.xTable-main').forEach((node) => {
            themeClasses.forEach((t) => node.classList.remove(t))
            node.classList.add('xTable-main', _theme)
        })
    }

    return {
        create: create,
        version: version,
        setNotFound: (value) => { notFound = value },
        getNotFound: () => notFound,
        getPrintHead: () => printHead,
        setPrintHead: (html) => { printHead = html },
        getPrintCss: () => extraPrintCss,
        setPrintCss: (css) => { extraPrintCss = css },
        setTheme: (_theme) => { defaultTheme = _theme; },
        changeTheme: changeTheme,
    }
})();
