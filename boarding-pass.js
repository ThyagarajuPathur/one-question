(() => {
  const pass = document.querySelector('#boardingPass');
  const save = document.querySelector('#saveBoardingPass');
  const status = document.querySelector('#saveStatus');
  const bodyFont = '700 21px Nunito, system-ui, sans-serif';

  function wrapLines(ctx, text, width){
    const graphemes = typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity:'grapheme' })
      : null;
    return text.split('\n').flatMap(paragraph => {
      const lines = [];
      let line = '';
      for (const word of paragraph.match(/\S+\s*|\s+/gu) || []){
        if (line && ctx.measureText((line + word).trimEnd()).width > width){
          lines.push(line.trimEnd());
          line = '';
        }
        if (ctx.measureText(word.trimEnd()).width <= width){
          line += word;
          continue;
        }
        const letters = graphemes ? Array.from(graphemes.segment(word), part => part.segment) : Array.from(word);
        for (const letter of letters){
          if (line && ctx.measureText((line + letter).trimEnd()).width > width){
            lines.push(line.trimEnd());
            line = '';
          }
          line += letter;
        }
      }
      return [...lines, line.trimEnd()];
    });
  }

  async function drawPass(){
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 576, inset = 24, cardWidth = width - inset * 2;
    const berry = '#9c123e', petal = '#ae2556';
    const fieldSpacing = 52, lineHeight = 29;
    const fieldLabels = [...pass.querySelectorAll('dt')];
    ctx.font = bodyFont;
    const fields = fieldLabels.map(label => ({
      label: label.textContent,
      lines: wrapLines(ctx, label.nextElementSibling.textContent, cardWidth - 72)
    }));
    const fieldsHeight = fields.reduce((sum, field) => sum + fieldSpacing + field.lines.length * lineHeight, 0);
    const footerY = 259 + fieldsHeight;
    const height = footerY + 108;
    // Keep extreme multiline ideas within mobile canvas limits.
    const scale = Math.min(2, Math.sqrt(12_000_000 / (width * height)), 8192 / height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(canvas.width / width, canvas.height / height);

    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#ffe9ea');
    background.addColorStop(1, '#ffc1d0');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const cardHeight = height - inset * 2;
    ctx.beginPath();
    ctx.roundRect(inset, inset, cardWidth, cardHeight, 24);
    ctx.fillStyle = '#fff8f1';
    ctx.shadowColor = '#a7244c42';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 7;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ffdee7';
    ctx.fillRect(inset, inset, cardWidth, 72);
    ctx.fillRect(inset, footerY, cardWidth, height - footerY);
    ctx.restore();
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    function write(text, font, color, x, y, align = 'left', maxWidth = cardWidth - 72){
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(text, x, y, maxWidth);
    }

    const handwriting = '700 31px Caveat, Georgia, serif';
    const labelFont = '800 15px Nunito, system-ui, sans-serif';
    write(pass.querySelector('header span').textContent, handwriting, petal, 59, 69);

    // The same carpet art as the on-screen ticket, embedded without a network request.
    const carpet = new Image();
    const markup = new XMLSerializer().serializeToString(document.querySelector('#carpetRug'));
    carpet.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    await carpet.decode();
    ctx.drawImage(carpet, width - 165, 34, 108, 54);
    write(pass.querySelector('h2').textContent, '400 33px Caprasimo, Georgia, serif', berry, width / 2, 149, 'center');
    write(pass.querySelector('#passengers').textContent, '700 45px Caveat, Georgia, serif', petal, width / 2, 204, 'center');

    let y = 253;
    for (const field of fields){
      write(field.label, labelFont, petal, width / 2, y, 'center');
      y += 30;
      for (const line of field.lines){
        write(line, bodyFont, berry, width / 2, y, 'center');
        y += lineHeight;
      }
      y += fieldSpacing - 30;
    }

    ctx.beginPath();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = '#df86a0';
    ctx.moveTo(inset, footerY);
    ctx.lineTo(width - inset, footerY);
    ctx.stroke();
    ctx.setLineDash([]);
    const [seats, gate] = pass.querySelectorAll('footer span');
    write(seats.firstChild.textContent.trim(), labelFont, petal, 60, footerY + 32);
    write(seats.querySelector('strong').textContent, bodyFont, berry, 60, footerY + 59);
    write(gate.firstChild.textContent.trim(), labelFont, petal, 228, footerY + 32);
    write(gate.querySelector('strong').textContent, bodyFont, berry, 228, footerY + 59);
    ctx.fillStyle = petal;
    for (let x = 382; x < 511; x += 13){
      ctx.fillRect(x, footerY + 22, 2, 39);
      ctx.fillRect(x + 5, footerY + 22, 4, 39);
    }

    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('PNG could not be created'));
    }, 'image/png'));
  }

  function download(blob, filename){
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // iCalendar text must escape punctuation and fold at 75 UTF-8 bytes.
  function calendarText(value){
    return value.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
  }

  function foldLine(line){
    const encoder = new TextEncoder();
    let result = '', length = 0;
    for (const char of line){
      const bytes = encoder.encode(char).length;
      if (length + bytes > 75){
        result += '\r\n ';
        length = 1;
      }
      result += char;
      length += bytes;
    }
    return result;
  }

  function saveDay(day){
    const date = day.replaceAll('-', '');
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    // A date-only start without an end is one all-day event in local time.
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Magic Carpet Airways//Our Date//EN',
      'BEGIN:VEVENT', 'UID:our-date-' + date + '@hey-pinky.pages.dev', 'DTSTAMP:' + timestamp,
      'DTSTART;VALUE=DATE:' + date, 'TRANSP:TRANSPARENT',
      'SUMMARY:' + calendarText(pass.querySelector('#passengers').textContent) + ' 💗',
      'DESCRIPTION:' + calendarText(pass.querySelector('#passPlan').textContent),
      'END:VEVENT', 'END:VCALENDAR', ''
    ];
    try {
      const file = new Blob([lines.map(foldLine).join('\r\n')], {type:'text/calendar;charset=utf-8'});
      download(file, 'our-date-' + day + '.ics');
      status.textContent = 'Open the calendar file to save ' + shortDate(day) + '.';
    } catch {
      status.textContent = 'Couldn’t create the calendar file. Please try again.';
    }
  }

  const picker = document.querySelector('#calendarPicker');
  document.querySelector('#addToCalendar').addEventListener('click', () => {
    const dates = [...state.dates].sort();
    if (dates.length === 1) return saveDay(dates[0]);
    const list = picker.querySelector('#calendarDays');
    list.replaceChildren(...dates.map(day => {
      const button = document.createElement('button');
      button.textContent = prettyDate(day);
      button.onclick = () => {
        picker.close();
        saveDay(day);
      };
      return button;
    }));
    picker.showModal();
  });

  save.addEventListener('click', async () => {
    save.disabled = true;
    status.textContent = 'Getting our pass ready…';
    try {
      download(await drawPass(), 'our-boarding-pass.png');
      status.textContent = 'Our pass is ready to keep. ♡';
    } catch {
      status.textContent = 'Try saving again, or take a screenshot of our pass.';
    } finally {
      save.disabled = false;
    }
  });
})();
