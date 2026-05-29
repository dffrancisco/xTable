import { describe, it, expect, beforeEach } from 'vitest'
import xTable from '../index.ts'

beforeEach(() => {
  document.body.innerHTML = '<div id="grid"></div>'
})

describe('xTable', () => {
  it('escapeCells escapa HTML nas celulas', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { Nome: { dataField: 'nome' } },
    })
    grid.source([{ nome: '<script>alert(1)</script>' }])
    const cell = document.querySelector('#grid .xTable-content [name="nome"]')
    expect(cell?.innerHTML).toContain('&lt;script&gt;')
    expect(cell?.innerHTML).not.toMatch(/<script>/i)
  })

  it('html: true permite HTML na coluna', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: {
        Img: { dataField: 'img', html: true, compare: 'img', center: true },
      },
      compare: {
        img: () => '<img src="x" alt="t">',
      },
    })
    grid.source([{ img: '1' }])
    const cell = document.querySelector('#grid .xTable-content [name="img"]')
    expect(cell?.querySelector('img')).toBeTruthy()
  })

  it('filter callback retorna quantidade correta', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { N: { dataField: 'n' } },
    })
    grid.source([{ n: 'alpha' }, { n: 'beta' }, { n: 'alphabet' }])
    let count = -1
    grid.filter('alpha', (c) => { count = c })
    expect(count).toBe(2)
  })

  it('create sem dados inicia sem quebrar', () => {
    const grid = new xTable.create({ el: '#grid' })
    expect(grid.data()).toEqual([])
  })

  it('destroy remove a tabela e deixa o container vazio', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { N: { dataField: 'n' } },
    })
    grid.source([{ n: 'x' }])
    expect(document.querySelector('#grid .xTable-content')).toBeTruthy()

    let called = false
    grid.destroy(() => { called = true })

    const el = document.querySelector('#grid') as HTMLElement
    expect(called).toBe(true)
    expect(el.innerHTML).toBe('')
    expect(el.classList.contains('xTable-main')).toBe(false)
    expect(document.querySelector('#grid .xTable-content')).toBeNull()

    expect(() => grid.destroy()).not.toThrow()
  })

  it('clear apaga dados e linhas do DOM', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { N: { dataField: 'n' } },
    })
    grid.source([{ n: 'a' }, { n: 'b' }])
    expect(grid.data().length).toBe(2)
    expect(document.querySelectorAll('#grid .xTable-content tbody tr').length).toBe(2)

    let called = false
    grid.clear(() => { called = true })

    expect(called).toBe(true)
    expect(grid.data()).toEqual([])
    expect(document.querySelectorAll('#grid .xTable-content tbody tr').length).toBe(0)
    expect(document.querySelector('#grid .xTable-content nav')).toBeNull()
  })

  it('querySourceAdd vazio encerra paginacao', () => {
    const grid = new xTable.create({
      el: '#grid',
      query: {
        execute: () => {},
      },
    })
    grid.queryOpen({})
    grid.querySourceAdd([])
    const ax = grid.getAx()
    expect(ax.queryComplete).toBe(true)
    expect(ax.controlScroll).toBe(false)
  })

  it('querySourceAdd vazio na primeira pagina limpa a tabela', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { N: { dataField: 'n' } },
      query: { execute: () => {} },
    })
    grid.source([{ n: 'antigo' }])
    expect(grid.data().length).toBe(1)
    grid.queryOpen({})
    grid.querySourceAdd([])
    expect(grid.data()).toEqual([])
    expect(document.querySelectorAll('#grid .xTable-content tbody tr').length).toBe(0)
  })
})
