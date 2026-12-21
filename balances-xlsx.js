/* Classeur Excel local du développement des soldes. */
(() => {
  'use strict';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packageRels = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const escape = value => String(value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, ' ')
    .replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
  const column = index => String.fromCharCode(65 + index);
  const relation = (id, type, target) => `<Relationship Id="${id}" Type="${office}/${type}" Target="${target}"/>`;
  const relationships = items => `<Relationships xmlns="${packageRels}">${items.join('')}</Relationships>`;
  const styles = `<styleSheet xmlns="${main}">
    <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
    <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF24465F"/><bgColor indexed="64"/></patternFill></fill></fills>
    <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="5">
      <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
      <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
      <xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
      <xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
      <xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    </cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  </styleSheet>`;

  function worksheet(rows, widths, filter) {
    const data = rows.map((row, i) => {
      const cells = row.map((cell, j) => {
        if (cell == null || cell === '') return '';
        const address = `r="${column(j)}${i + 1}"`;
        const style = i === 0 ? 1 : cell.style || 0;
        const value = cell.value ?? cell;
        if (typeof value === 'number' && Number.isFinite(value)) return `<c ${address} s="${style}"><v>${value}</v></c>`;
        return `<c ${address} s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;
      });
      return `<row r="${i + 1}">${cells.join('')}</row>`;
    });
    const columns = widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`);
    const header = filter ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '';
    const autoFilter = filter ? `<autoFilter ref="A1:${column(widths.length - 1)}${rows.length}"/>` : '';
    return `<worksheet xmlns="${main}">${header}<cols>${columns.join('')}</cols><sheetData>${data.join('')}</sheetData>${autoFilter}</worksheet>`;
  }

  async function createWorkbook(control, details, widths) {
    const zip = new globalThis.JSZip();
    const add = (path, xml) => zip.file(path, declaration + xml);
    add('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${mime}.sheet.main+xml"/>
      <Override PartName="/xl/styles.xml" ContentType="${mime}.styles+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${mime}.worksheet+xml"/>
      <Override PartName="/xl/worksheets/sheet2.xml" ContentType="${mime}.worksheet+xml"/>
    </Types>`);
    add('_rels/.rels', relationships([relation('rId1', 'officeDocument', 'xl/workbook.xml')]));
    add('xl/workbook.xml', `<workbook xmlns="${main}" xmlns:r="${office}"><bookViews><workbookView/></bookViews><sheets>
      <sheet name="Contrôle" sheetId="1" r:id="rId1"/><sheet name="Pièces" sheetId="2" r:id="rId2"/>
    </sheets></workbook>`);
    add('xl/_rels/workbook.xml.rels', relationships([
      relation('rId1', 'worksheet', 'worksheets/sheet1.xml'), relation('rId2', 'worksheet', 'worksheets/sheet2.xml'),
      relation('rId3', 'styles', 'styles.xml')
    ]));
    add('xl/styles.xml', styles);
    add('xl/worksheets/sheet1.xml', worksheet(control, [34, 55, 24, 24], false));
    add('xl/worksheets/sheet2.xml', worksheet(details, widths, true));
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }
  globalThis.OC_BALANCES_XLSX = createWorkbook;
})();
