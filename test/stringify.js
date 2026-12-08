import test from 'ava'
import { parse, parseDefaults, stringify } from '../lib'
import { formatAttributes } from '../lib/stringify'

test('stringify() should handle simple conversions', (t) => {
  const str1 = '<h1>Text</h1>'
  t.is(stringify(parse(str1)), str1)

  const str2 = 'Text'
  t.is(stringify(parse(str2)), str2)

  const str3 = '<!--Comment-->'
  t.is(stringify(parse(str3)), str3)
})

test('stringify() should work for void elements', (t) => {
  const meta = "<meta charset='utf8'>"
  t.is(stringify(parse(meta)), meta)

  const link = "<link rel='stylesheet' href='file.css'>"
  t.is(stringify(parse(link)), link)
})

test('stringify() should build the class attribute properly', (t) => {
  const elem = "<div class='foo bar baz'></div>"
  t.is(stringify(parse(elem)), elem)
})

test('stringify() should build data-* attributes properly', (t) => {
  const elem = "<div data-one='5' data-two='five'></div>"
  t.is(stringify(parse(elem)), elem)
})

test('stringify() should build the style attribute properly', (t) => {
  const elem = "<div style='color: #fff; font-size: 12px'></div>"
  t.is(stringify(parse(elem)), elem)
})

test('stringify() should do basic escaping if a value contains either single or double quotes', (t) => {
  const html = '<div data-val="cake is \'good\'"></div>'
  t.is(stringify(parse(html)), html)
})

test('stringify() should preserve whitespace', (t) => {
  const html = [
    '<html>    ',
    '    <h1>    Document    </h1>',
    '</html>   ',
  ].join('\n')
  t.is(stringify(parse(html)), html)
})

test('formatAttributes should stringify attribute lists correctly', (t) => {
  t.is(formatAttributes([]), '')
  t.is(
    formatAttributes([
      {
        key: 'disabled',
        value: null,
      },
    ]),
    ' disabled',
  )
  t.is(
    formatAttributes([
      {
        key: 'data-key',
        value: '123',
      },
    ]),
    " data-key='123'",
  )
})

test('stringify() should use single quotes if attribute contains double quote', (t) => {
  const html = `<div data-val='cake is "good"'></div>`
  t.is(stringify(parse(html)), html)
})

test('stringify() should use double quotes if attribute contains single quote', (t) => {
  const html = `<div data-val="cake is 'good'"></div>`
  t.is(stringify(parse(html)), html)
})

test('stringify() should prefer double quotes if requested', (t) => {
  const input = `<div data-val='cake is good'></div>`
  const output = `<div data-val="cake is good"></div>`
  t.is(
    stringify(parse(input), {
      ...parseDefaults,
      preferDoubleQuoteAttributes: true,
    }),
    output,
  )
})

test('stringify() should keep raw text element content inert on round trips', (t) => {
  // malformed input where a parent closes inside a raw text element must
  // not let the trailing content escape as live markup (mutation XSS)
  const tags = [
    'textarea',
    'title',
    'iframe',
    'xmp',
    'noembed',
    'noframes',
    'noscript',
    'script',
    'style',
  ]
  for (const tag of tags) {
    const input = `<div><${tag}></div><img src=x onerror=alert(1)>`
    const output = stringify(parse(input))
    t.is(
      output,
      `<div><${tag}></div><img src=x onerror=alert(1)></${tag}></div>`,
      tag,
    )
  }

  const truncated = '<div><textarea><img src=x onerror=alert(1)>'
  t.is(
    stringify(parse(truncated)),
    '<div><textarea><img src=x onerror=alert(1)></textarea></div>',
  )

  const plaintext = '<plaintext>x</plaintext><img src=x onerror=alert(1)>'
  t.is(stringify(parse(plaintext)), plaintext + '</plaintext>')
})
