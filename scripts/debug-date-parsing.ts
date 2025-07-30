async function debugDateParsing() {
  try {
    console.log('Debugging date parsing...')
    
    const startDateStr = '20250731T000000'
    console.log('Start date string:', startDateStr)
    
    // Test the date parsing
    const startDate = new Date(startDateStr.replace(/[-:]/g, '').replace('T', ' '))
    console.log('Parsed date:', startDate)
    console.log('ISO string:', startDate.toISOString())
    
    const cleanRruleString = `DTSTART:${startDate.toISOString().replace(/[-:]/g, '').split('.')[0]}Z\nRRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR,SA,SU`
    console.log('Clean RRULE string:', cleanRruleString)
    
  } catch (error) {
    console.error('Error debugging date parsing:', error)
  }
}

debugDateParsing() 