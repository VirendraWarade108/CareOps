'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { 
  Sparkles, 
  Building2, 
  Clock, 
  DollarSign, 
  CheckCircle2, 
  Loader2,
  ArrowRight,
  Edit3,
  Calendar
} from 'lucide-react'
import { startAIOnboarding, completeOnboarding } from '@/actions/onboarding.actions'
import { AIOnboardingResult } from '@/lib/ai'

type WizardStep = 'input' | 'review' | 'processing' | 'success'

const EXAMPLE_PROMPTS = [
  "I run a dental clinic open 9-5, Monday to Friday. My main service is Root Canal for $500.",
  "SmileBright Salon in Los Angeles, open 8am-6pm weekdays and Saturday 10-4. Haircut $80, Color $150.",
  "Therapy practice offering 60-minute sessions at $120/hour, Tuesday through Saturday 10am-7pm.",
]

export default function OnboardingPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  
  const [step, setStep] = useState<WizardStep>('input')
  const [userInput, setUserInput] = useState('')
  const [aiResult, setAiResult] = useState<AIOnboardingResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Handle AI Processing
  const handleProcessInput = async () => {
    if (!userInput.trim() || userInput.trim().length < 10) {
      setError('Please provide more details about your business (at least 10 characters)')
      return
    }

    setError(null)
    setStep('processing')

    startTransition(async () => {
      const response = await startAIOnboarding(userInput)
      
      if (response.success && response.data) {
        setAiResult(response.data)
        setStep('review')
      } else {
        setError(response.message || 'Failed to process your input')
        setStep('input')
      }
    })
  }

  // Handle Final Save
  const handleSaveOnboarding = async () => {
    if (!aiResult) return

    setStep('processing')

    startTransition(async () => {
      const response = await completeOnboarding(aiResult)
      
      if (response.success) {
        setStep('success')
        setTimeout(() => {
          router.push('/dashboard')
          router.refresh()
        }, 2000)
      } else {
        setError(response.message || 'Failed to save onboarding data')
        setStep('review')
      }
    })
  }

  // Use example prompt
  const handleUseExample = (example: string) => {
    setUserInput(example)
  }

  // Go back to edit
  const handleBackToEdit = () => {
    setStep('input')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              {step === 'input' && 'Step 1: Describe Your Business'}
              {step === 'review' && 'Step 2: Review & Confirm'}
              {step === 'processing' && 'Processing...'}
              {step === 'success' && 'All Set!'}
            </span>
            <span className="text-sm text-gray-500">
              {step === 'input' && '50%'}
              {step === 'review' && '90%'}
              {(step === 'processing' || step === 'success') && '100%'}
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 ease-out"
              style={{ 
                width: 
                  step === 'input' ? '50%' : 
                  step === 'review' ? '90%' : '100%' 
              }}
            />
          </div>
        </div>

        {/* Main Card */}
        <Card className="shadow-2xl border-0 overflow-hidden">
          {/* Input Step */}
          {step === 'input' && (
            <>
              <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-8 w-8" />
                  <div>
                    <CardTitle className="text-2xl">Smart Onboarding</CardTitle>
                    <CardDescription className="text-blue-100">
                      Describe your business in plain English, and our AI will set everything up for you
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Error Alert */}
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Input Area */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-700">
                    Tell us about your business
                  </label>
                  <Textarea
                    placeholder="Example: I run a dental clinic open 9-5, Monday to Friday. My main service is Root Canal for $500."
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    className="min-h-[120px] resize-none text-base"
                    disabled={isPending}
                  />
                  <p className="text-xs text-gray-500">
                    Include: Business type, hours, days open, and at least one service with pricing
                  </p>
                </div>

                {/* Example Prompts */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Quick Examples:</p>
                  <div className="grid gap-2">
                    {EXAMPLE_PROMPTS.map((example, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleUseExample(example)}
                        className="text-left p-3 rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all text-sm text-gray-600 hover:text-gray-900"
                        disabled={isPending}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <Button 
                  onClick={handleProcessInput}
                  disabled={isPending || !userInput.trim()}
                  size="lg"
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing with AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Process with AI
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </CardContent>
            </>
          )}

          {/* Processing Step */}
          {step === 'processing' && (
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center text-center space-y-4">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 animate-pulse" />
                  <Sparkles className="absolute inset-0 m-auto h-10 w-10 text-white animate-pulse" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Processing Your Information...
                </h3>
                <p className="text-gray-500 max-w-md">
                  Our AI is analyzing your business details and setting up your profile
                </p>
              </div>
            </CardContent>
          )}

          {/* Review Step */}
          {step === 'review' && aiResult && (
            <>
              <CardHeader className="bg-gradient-to-r from-green-600 to-teal-600 text-white">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8" />
                  <div>
                    <CardTitle className="text-2xl">Review Your Setup</CardTitle>
                    <CardDescription className="text-green-100">
                      Everything looks good! Review and confirm to continue
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Error Alert */}
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* AI Confidence Badge */}
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-sm">
                    AI Confidence: {Math.round(aiResult.confidence * 100)}%
                  </Badge>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={handleBackToEdit}
                    disabled={isPending}
                  >
                    <Edit3 className="mr-2 h-4 w-4" />
                    Edit Input
                  </Button>
                </div>

                {/* Business Profile Card */}
                <Card className="border-2 border-blue-100">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-blue-600" />
                      <CardTitle className="text-lg">Business Profile</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Business Name</p>
                        <p className="font-medium">{aiResult.businessProfile.businessName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium text-sm">{aiResult.businessProfile.businessEmail}</p>
                      </div>
                      {aiResult.businessProfile.businessPhone && (
                        <div>
                          <p className="text-sm text-gray-500">Phone</p>
                          <p className="font-medium">{aiResult.businessProfile.businessPhone}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-500">Timezone</p>
                        <p className="font-medium">{aiResult.businessProfile.timezone}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Business Hours Card */}
                <Card className="border-2 border-purple-100">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-purple-600" />
                      <CardTitle className="text-lg">Business Hours</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(aiResult.businessHours).map(([day, hours]) => (
                        <div key={day} className="flex items-center justify-between py-1 px-2 rounded hover:bg-gray-50">
                          <span className="font-medium text-sm capitalize">{day}</span>
                          <span className="text-sm text-gray-600">
                            {hours.closed ? (
                              <Badge variant="secondary" className="text-xs">Closed</Badge>
                            ) : (
                              `${hours.open} - ${hours.close}`
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Services Card */}
                <Card className="border-2 border-green-100">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <CardTitle className="text-lg">Services</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {aiResult.services.map((service, idx) => (
                      <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-gray-900">{service.name}</h4>
                            <p className="text-sm text-gray-600 mt-1">{service.description}</p>
                          </div>
                          <Badge className="bg-green-600">${service.price}</Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Calendar className="h-4 w-4" />
                          <span>{service.durationMinutes} minutes</span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Separator />

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button 
                    variant="outline"
                    onClick={handleBackToEdit}
                    disabled={isPending}
                    className="flex-1"
                  >
                    <Edit3 className="mr-2 h-4 w-4" />
                    Start Over
                  </Button>
                  <Button 
                    onClick={handleSaveOnboarding}
                    disabled={isPending}
                    size="lg"
                    className="flex-1 bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Confirm & Complete Setup
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </>
          )}

          {/* Success Step */}
          {step === 'success' && (
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center text-center space-y-4">
                <div className="h-20 w-20 rounded-full bg-gradient-to-r from-green-600 to-teal-600 flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">
                  All Set! 🎉
                </h3>
                <p className="text-gray-600 max-w-md">
                  Your CareOps platform is ready. Redirecting to your dashboard...
                </p>
                <div className="flex gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-600 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="h-2 w-2 rounded-full bg-green-600 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="h-2 w-2 rounded-full bg-green-600 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Footer Note */}
        <p className="text-center text-sm text-gray-500 mt-6">
          Powered by AI • Secure • HIPAA-Ready Architecture
        </p>
      </div>
    </div>
  )
}