// AI-S5 Listing Writer (rule-based for the demo).
// Writes a title, description and three highlights only from the facts the agent entered — it never invents features.

const AREA_NOTES = {
  gulberg: 'close to MM Alam Road, cafes and Jilani Park',
  dha: 'in a planned community with wide roads, parks and round-the-clock security',
  bahria: 'inside a gated community with schools, parks and a grand mosque nearby',
  clifton: 'a short drive from the seafront, good schools and the best dining in Karachi',
  'f-7': 'on a quiet, green sector street near Jinnah Super Market',
  'f-11': 'close to F-11 Markaz shops and the Margalla hills',
  'e-11': 'with easy access to the Margalla hills and the motorway',
  'blue area': 'on Islamabad’s main business avenue with metro bus access',
  'model town': 'in one of Lahore’s oldest, leafiest neighbourhoods',
}

const areaNote = (area = '') => {
  const a = area.toLowerCase()
  const key = Object.keys(AREA_NOTES).find((k) => a.includes(k))
  return key ? AREA_NOTES[key] : null
}

const typeWord = (t) => ({ Apartment: 'apartment', House: 'house', Plot: 'plot', Commercial: 'commercial space' }[t] || 'property')

const article = (w) => (/^([aeiou]|8|11 |18 )/i.test(w) ? 'An' : 'A')

const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function suggestTitle(f) {
  const size = f.sizeLabel ? `${f.sizeLabel} ` : ''
  if (f.type === 'Plot') return `${size}plot in ${f.area}`.replace(/^\w/, (c) => c.toUpperCase())
  if (f.type === 'Commercial') return `${f.purpose === 'rent' ? 'Office space for rent' : 'Commercial space'}, ${f.area}`
  const beds = f.beds ? `${f.beds}-bed ` : ''
  const furn = f.furnished ? 'Furnished ' : ''
  return `${furn}${beds}${typeWord(f.type)}${f.type === 'House' && f.sizeLabel ? ` (${f.sizeLabel})` : ''} in ${f.area}`.replace(/^\w/, (c) => c.toUpperCase())
}

export function writeListing(f, tone = 'standard') {
  const kind = typeWord(f.type)
  const where = `${f.area}, ${f.city}`
  const note = areaNote(f.area)
  const am = (f.amenities || []).filter((a) => a !== 'Furnished')
  const rooms = f.type === 'Plot' ? '' : [f.beds ? `${f.beds} bedroom${f.beds > 1 ? 's' : ''}` : null, f.baths ? `${f.baths} bathroom${f.baths > 1 ? 's' : ''}` : null].filter(Boolean)
  const luxe = tone === 'luxury'

  const s = []
  if (f.type === 'Plot') {
    s.push(`${f.sizeLabel ? `${article(f.sizeLabel)} ${f.sizeLabel}` : 'A'} plot in ${where}${note ? `, ${note}` : ''}.`)
    if (am.length) s.push(`It comes with ${list(am.map((a) => a.toLowerCase()))}.`)
    s.push(f.purpose === 'rent' ? 'Available to lease.' : 'A good choice for building a family home or as a long-term investment.')
  } else {
    const open = luxe
      ? `An elegant ${f.furnished ? 'fully furnished ' : ''}${kind} of ${f.sizeLabel} in ${where}${note ? `, ${note}` : ''}.`
      : `${article(f.furnished ? 'furnished' : kind)} ${f.furnished ? 'furnished ' : ''}${kind} of ${f.sizeLabel} in ${where}${note ? `, ${note}` : ''}.`
    s.push(open)
    if (rooms.length) s.push(`${luxe ? 'The home offers' : 'It has'} ${list(rooms)}${f.parking ? ` and parking for ${f.parking} car${f.parking > 1 ? 's' : ''}` : ''}.`)
    else if (f.parking) s.push(`Parking for ${f.parking} car${f.parking > 1 ? 's' : ''} is included.`)
    if (am.length) s.push(`${luxe ? 'Residents enjoy' : 'Features include'} ${list(am.slice(0, 6).map((a) => a.toLowerCase()))}.`)
    if (f.yearBuilt) s.push(`Built in ${f.yearBuilt}${new Date().getFullYear() - f.yearBuilt <= 3 ? ', so it is nearly new' : ''}.`)
    if (f.furnished) s.push(f.purpose === 'rent' ? 'Ready to move in with furniture and appliances.' : 'Sold with furniture, so you can move in straight away.')
    s.push(f.purpose === 'rent' ? 'Contact us to arrange a viewing.' : 'Book a viewing to see it in person or on a video call.')
  }
  const description = tone === 'short' ? s.slice(0, 2).join(' ') : s.join(' ')

  const hl = []
  if (f.furnished) hl.push('Fully furnished')
  if (note) hl.push(note.charAt(0).toUpperCase() + note.slice(1).split(',')[0])
  am.slice(0, 4).forEach((a) => hl.length < 3 && hl.push(a))
  if (hl.length < 3 && f.parking) hl.push(`${f.parking} parking space${f.parking > 1 ? 's' : ''}`)
  if (hl.length < 3 && f.yearBuilt) hl.push(`Built ${f.yearBuilt}`)
  if (hl.length < 3 && f.sizeLabel) hl.push(f.sizeLabel)

  return { title: suggestTitle(f), description, highlights: hl.slice(0, 3) }
}
