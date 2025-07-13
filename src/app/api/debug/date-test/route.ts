import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const testDate = searchParams.get('date') // Format: YYYY-MM-DD
    
    if (!testDate) {
      return NextResponse.json({ error: 'Date parameter required (YYYY-MM-DD)' })
    }
    
    // Test different date creation methods
    const dateFromString = new Date(testDate)
    const dateFromISO = new Date(testDate + 'T00:00:00')
    const dateFromParts = new Date(parseInt(testDate.split('-')[0]), parseInt(testDate.split('-')[1]) - 1, parseInt(testDate.split('-')[2]))
    
    // Test date formatting
    const isoString = dateFromString.toISOString()
    const isoDateOnly = dateFromString.toISOString().split('T')[0]
    const localDateString = dateFromString.toDateString()
    
    // Manual formatting
    const year = dateFromString.getFullYear()
    const month = (dateFromString.getMonth() + 1).toString().padStart(2, '0')
    const day = dateFromString.getDate().toString().padStart(2, '0')
    const manualFormat = `${year}-${month}-${day}`
    
    return NextResponse.json({
      success: true,
      data: {
        inputDate: testDate,
        dateFromString: {
          date: dateFromString,
          isoString,
          isoDateOnly,
          localDateString,
          manualFormat,
          year,
          month,
          day
        },
        dateFromISO: {
          date: dateFromISO,
          isoString: dateFromISO.toISOString(),
          isoDateOnly: dateFromISO.toISOString().split('T')[0],
          localDateString: dateFromISO.toDateString()
        },
        dateFromParts: {
          date: dateFromParts,
          isoString: dateFromParts.toISOString(),
          isoDateOnly: dateFromParts.toISOString().split('T')[0],
          localDateString: dateFromParts.toDateString()
        },
        timezone: {
          offset: dateFromString.getTimezoneOffset(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      }
    })
  } catch (error) {
    console.error('Error in date test:', error)
    return NextResponse.json(
      { error: 'Failed to test date handling' },
      { status: 500 }
    )
  }
} 