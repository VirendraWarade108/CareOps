// src/lib/ai.ts

/**
 * AI-Powered Onboarding Service
 * Extracts structured data from natural language input
 * Supports both rule-based parsing and OpenAI API fallback
 */

export interface AIOnboardingResult {
  businessProfile: {
    businessName: string
    businessEmail: string
    businessPhone: string | null
    timezone: string
  }
  businessHours: {
    monday: { open: string; close: string; closed: boolean }
    tuesday: { open: string; close: string; closed: boolean }
    wednesday: { open: string; close: string; closed: boolean }
    thursday: { open: string; close: string; closed: boolean }
    friday: { open: string; close: string; closed: boolean }
    saturday: { open: string; close: string; closed: boolean }
    sunday: { open: string; close: string; closed: boolean }
  }
  services: Array<{
    name: string
    description: string
    durationMinutes: number
    price: number
  }>
  confidence: number // 0-1 score
}

/**
 * Main AI Processing Function
 */
export async function processOnboardingInput(
  input: string,
  userEmail: string
): Promise<AIOnboardingResult> {
  // Try OpenAI API if key is available
  if (process.env.OPENAI_API_KEY) {
    try {
      return await processWithOpenAI(input, userEmail)
    } catch (error) {
      console.error('OpenAI API failed, falling back to rule-based parsing:', error)
    }
  }

  // Fallback to intelligent rule-based parsing
  return await processWithRules(input, userEmail)
}

/**
 * OpenAI API Processing (Production-Ready)
 */
async function processWithOpenAI(
  input: string,
  userEmail: string
): Promise<AIOnboardingResult> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an AI assistant that extracts business information from natural language.
Extract the following in valid JSON format:
- businessName (string)
- businessPhone (string or null)
- timezone (best guess, default "America/New_York")
- businessHours (object with days monday-sunday, each having open/close times in HH:MM format and closed boolean)
- services (array of objects with name, description, durationMinutes, price)

If hours are mentioned as "9-5" or "9am-5pm", convert to 24-hour format "09:00" and "17:00".
If days are mentioned (e.g., "Monday to Friday"), set those days with the hours and others as closed.
If no specific hours given, default to 09:00-17:00 weekdays.
If price has $ symbol, extract the number.
Respond ONLY with valid JSON, no markdown formatting.`,
        },
        {
          role: 'user',
          content: input,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`)
  }

  const data = await response.json()
  const parsed = JSON.parse(data.choices[0].message.content)

  return {
    businessProfile: {
      businessName: parsed.businessName || 'My Business',
      businessEmail: userEmail,
      businessPhone: parsed.businessPhone || null,
      timezone: parsed.timezone || 'America/New_York',
    },
    businessHours: parsed.businessHours || getDefaultHours(),
    services: parsed.services || [],
    confidence: 0.95,
  }
}

/**
 * Rule-Based Intelligent Parsing (Hackathon Demo)
 */
async function processWithRules(
  input: string,
  userEmail: string
): Promise<AIOnboardingResult> {
  // Simulate AI processing delay (for demo realism)
  await new Promise(resolve => setTimeout(resolve, 1500))

  const lowerInput = input.toLowerCase()

  // Extract Business Name
  const businessName = extractBusinessName(input)

  // Extract Phone Number
  const businessPhone = extractPhone(input)

  // Extract Timezone
  const timezone = extractTimezone(input)

  // Extract Business Hours
  const businessHours = extractBusinessHours(input)

  // Extract Services
  const services = extractServices(input)

  return {
    businessProfile: {
      businessName,
      businessEmail: userEmail,
      businessPhone,
      timezone,
    },
    businessHours,
    services,
    confidence: 0.85,
  }
}

/**
 * Extract Business Name
 */
function extractBusinessName(input: string): string {
  const patterns = [
    /(?:i run|i own|my business is|business name is|called)\s+([a-z0-9\s&'-]+?)(?:\s+(?:clinic|salon|spa|studio|practice|consulting|services|office|dental|medical|therapy))/i,
    /([a-z0-9\s&'-]+?)\s+(?:clinic|salon|spa|studio|practice|consulting|dental|medical|therapy)/i,
  ]

  for (const pattern of patterns) {
    const match = input.match(pattern)
    if (match) {
      return match[1].trim().replace(/\b\w/g, l => l.toUpperCase())
    }
  }

  // Business type detection
  if (/dental|dentist|tooth/i.test(input)) return 'My Dental Clinic'
  if (/salon|hair|beauty/i.test(input)) return 'My Salon'
  if (/therapy|therapist|counseling/i.test(input)) return 'My Therapy Practice'
  if (/consulting|consultant/i.test(input)) return 'My Consulting Services'
  if (/medical|clinic|doctor/i.test(input)) return 'My Medical Clinic'

  return 'My Business'
}

/**
 * Extract Phone Number
 */
function extractPhone(input: string): string | null {
  const phonePattern = /(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/
  const match = input.match(phonePattern)
  return match ? match[0] : null
}

/**
 * Extract Timezone
 */
function extractTimezone(input: string): string {
  const timezones: Record<string, string> = {
    'pacific|pst|pdt|california|seattle|la|los angeles': 'America/Los_Angeles',
    'mountain|mst|mdt|denver|phoenix': 'America/Denver',
    'central|cst|cdt|chicago|texas': 'America/Chicago',
    'eastern|est|edt|new york|miami|boston': 'America/New_York',
  }

  for (const [pattern, tz] of Object.entries(timezones)) {
    if (new RegExp(pattern, 'i').test(input)) {
      return tz
    }
  }

  return 'America/New_York'
}

/**
 * Extract Business Hours
 */
function extractBusinessHours(input: string): AIOnboardingResult['businessHours'] {
  const hours = getDefaultHours()

  // Extract time range (e.g., "9-5", "9am-5pm", "9:00-17:00")
  const timePattern = /(\d{1,2})(?::(\d{2}))?\s*(?:am|a\.m\.)?\s*(?:-|to|until)\s*(\d{1,2})(?::(\d{2}))?\s*(?:pm|p\.m\.)?/i
  const timeMatch = input.match(timePattern)

  let openTime = '09:00'
  let closeTime = '17:00'

  if (timeMatch) {
    let openHour = parseInt(timeMatch[1])
    const openMin = timeMatch[2] || '00'
    let closeHour = parseInt(timeMatch[3])
    const closeMin = timeMatch[4] || '00'

    // Handle PM conversion
    if (/pm|p\.m\./i.test(input) && closeHour < 12) {
      closeHour += 12
    }
    if (openHour < 8 && closeHour > 12) {
      openHour += 12
    }

    openTime = `${openHour.toString().padStart(2, '0')}:${openMin}`
    closeTime = `${closeHour.toString().padStart(2, '0')}:${closeMin}`
  }

  // Detect days (default: Monday-Friday)
  const daysOpen = {
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: false,
    sunday: false,
  }

  if (/monday\s+(?:to|through|-)\s+saturday|mon-sat|weekdays\s+and\s+saturday/i.test(input)) {
    daysOpen.saturday = true
  }
  if (/seven\s+days|7\s+days|every\s+day|daily/i.test(input)) {
    daysOpen.saturday = true
    daysOpen.sunday = true
  }
  if (/monday\s+(?:to|through|-)\s+sunday|mon-sun/i.test(input)) {
    daysOpen.saturday = true
    daysOpen.sunday = true
  }

  // Apply hours to open days
  Object.keys(hours).forEach(day => {
    const dayKey = day as keyof typeof daysOpen
    if (daysOpen[dayKey]) {
      hours[day] = { open: openTime, close: closeTime, closed: false }
    }
  })

  return hours
}

/**
 * Extract Services
 */
function extractServices(input: string): AIOnboardingResult['services'] {
  const services: AIOnboardingResult['services'] = []

  // Common service patterns
  const servicePatterns = [
    {
      pattern: /(?:main service is|offering|provide)\s+([a-z\s]+?)(?:\s+for\s+)?\$?(\d+)/i,
      durationGuess: 60,
    },
    {
      pattern: /(root canal|cleaning|consultation|haircut|massage|therapy session|checkup)\s*(?:for\s*)?\$?(\d+)/i,
      durationGuess: 60,
    },
  ]

  for (const { pattern, durationGuess } of servicePatterns) {
    const match = input.match(pattern)
    if (match) {
      const serviceName = match[1].trim().replace(/\b\w/g, l => l.toUpperCase())
      const price = parseFloat(match[2])

      services.push({
        name: serviceName,
        description: `Professional ${serviceName.toLowerCase()} service`,
        durationMinutes: durationGuess,
        price: price,
      })
    }
  }

  // Fallback default service if none detected
  if (services.length === 0) {
    const businessType = extractBusinessType(input)
    services.push({
      name: `${businessType} Session`,
      description: `Professional ${businessType.toLowerCase()} service`,
      durationMinutes: 60,
      price: 100,
    })
  }

  return services
}

/**
 * Extract Business Type
 */
function extractBusinessType(input: string): string {
  if (/dental|dentist/i.test(input)) return 'Dental'
  if (/salon|hair/i.test(input)) return 'Hair'
  if (/therapy|counseling/i.test(input)) return 'Therapy'
  if (/consulting/i.test(input)) return 'Consulting'
  if (/medical|clinic/i.test(input)) return 'Medical'
  return 'General'
}

/**
 * Get Default Business Hours (Monday-Friday 9-5)
 */
function getDefaultHours(): AIOnboardingResult['businessHours'] {
  const weekdayHours = { open: '09:00', close: '17:00', closed: false }
  const closedDay = { open: '09:00', close: '17:00', closed: true }

  return {
    monday: weekdayHours,
    tuesday: weekdayHours,
    wednesday: weekdayHours,
    thursday: weekdayHours,
    friday: weekdayHours,
    saturday: closedDay,
    sunday: closedDay,
  }
}