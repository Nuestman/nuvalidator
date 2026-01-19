"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format } from "date-fns"

interface InterviewDetailsViewProps {
  painPoints: Array<{
    id: number
    pain_point_description: string
    specific_example: string | null
    frequency: string | null
    impact: string | null
    emotional_language: string | null
    workarounds_created: string | null
    created_at: Date
  }>
  solutions: Array<{
    id: number
    solution_type: string
    tool_name: string | null
    what_they_like: string | null
    what_they_hate: string | null
    why_they_chose_it: string | null
    why_they_stay: string | null
    created_at: Date
  }>
  quotes: Array<{
    id: number
    quote_text: string
    context: string | null
    category: string | null
    created_at: Date
  }>
  followUps: Array<{
    id: number
    action_type: string
    action_description: string | null
    due_date: Date | null
    completed: boolean
    completed_at: Date | null
    notes: string | null
    created_at: Date
  }>
  notes: string | null
}

export function InterviewDetailsView({
  painPoints,
  solutions,
  quotes,
  followUps,
  notes,
}: InterviewDetailsViewProps) {
  return (
    <Tabs defaultValue="pain-points" className="space-y-4">
      <TabsList>
        <TabsTrigger value="pain-points">
          Pain Points ({painPoints.length})
        </TabsTrigger>
        <TabsTrigger value="solutions">
          Current Solutions ({solutions.length})
        </TabsTrigger>
        <TabsTrigger value="quotes">
          Key Quotes ({quotes.length})
        </TabsTrigger>
        <TabsTrigger value="follow-ups">
          Follow-ups ({followUps.length})
        </TabsTrigger>
        {notes && (
          <TabsTrigger value="notes">
            Notes
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="pain-points" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Pain Points</CardTitle>
            <CardDescription>
              Challenges and problems identified during the interview
            </CardDescription>
          </CardHeader>
          <CardContent>
            {painPoints.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pain points recorded.</p>
            ) : (
              <div className="space-y-4">
                {painPoints.map((pp) => (
                  <div key={pp.id} className="p-4 border rounded-lg space-y-2">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold">{pp.pain_point_description}</h3>
                      <div className="flex gap-2">
                        {pp.impact && (
                          <Badge
                            variant={
                              pp.impact === "critical"
                                ? "destructive"
                                : pp.impact === "high"
                                ? "secondary"
                                : "outline"
                            }
                          >
                            {pp.impact} impact
                          </Badge>
                        )}
                        {pp.frequency && (
                          <Badge variant="outline">{pp.frequency}</Badge>
                        )}
                      </div>
                    </div>
                    {pp.specific_example && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Example:</p>
                        <p className="text-sm">{pp.specific_example}</p>
                      </div>
                    )}
                    {pp.emotional_language && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Emotional Language:</p>
                        <p className="text-sm italic">"{pp.emotional_language}"</p>
                      </div>
                    )}
                    {pp.workarounds_created && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Workarounds:</p>
                        <p className="text-sm">{pp.workarounds_created}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="solutions" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Current Solutions</CardTitle>
            <CardDescription>
              Tools and systems the church is currently using
            </CardDescription>
          </CardHeader>
          <CardContent>
            {solutions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No current solutions recorded.</p>
            ) : (
              <div className="space-y-4">
                {solutions.map((sol) => (
                  <div key={sol.id} className="p-4 border rounded-lg space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{sol.tool_name || "Unnamed Tool"}</h3>
                        <Badge variant="outline" className="mt-1">{sol.solution_type}</Badge>
                      </div>
                    </div>
                    {sol.what_they_like && (
                      <div>
                        <p className="text-sm font-medium text-green-700 mb-1">✓ What they like:</p>
                        <p className="text-sm">{sol.what_they_like}</p>
                      </div>
                    )}
                    {sol.what_they_hate && (
                      <div>
                        <p className="text-sm font-medium text-red-700 mb-1">✗ What they hate:</p>
                        <p className="text-sm">{sol.what_they_hate}</p>
                      </div>
                    )}
                    {sol.why_they_chose_it && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Why they chose it:</p>
                        <p className="text-sm">{sol.why_they_chose_it}</p>
                      </div>
                    )}
                    {sol.why_they_stay && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Why they stay:</p>
                        <p className="text-sm">{sol.why_they_stay}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="quotes" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Key Quotes</CardTitle>
            <CardDescription>
              Important quotes and statements from the interview
            </CardDescription>
          </CardHeader>
          <CardContent>
            {quotes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No quotes recorded.</p>
            ) : (
              <div className="space-y-4">
                {quotes.map((quote) => (
                  <div key={quote.id} className="p-4 border-l-4 border-primary bg-muted/50 rounded space-y-2">
                    <p className="text-sm italic">"{quote.quote_text}"</p>
                    {quote.context && (
                      <p className="text-xs text-muted-foreground">Context: {quote.context}</p>
                    )}
                    {quote.category && (
                      <Badge variant="outline" className="text-xs">{quote.category}</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="follow-ups" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Follow-up Actions</CardTitle>
            <CardDescription>
              Actions and follow-ups from this interview
            </CardDescription>
          </CardHeader>
          <CardContent>
            {followUps.length === 0 ? (
              <p className="text-sm text-muted-foreground">No follow-up actions recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-medium w-12">#</th>
                      <th className="text-left p-4 font-medium">Action Type</th>
                      <th className="text-left p-4 font-medium">Description</th>
                      <th className="text-left p-4 font-medium">Due Date</th>
                      <th className="text-left p-4 font-medium">Status</th>
                      <th className="text-left p-4 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.map((fu, index) => (
                      <tr key={fu.id} className="border-b hover:bg-muted/50">
                        <td className="p-4 font-medium">{index + 1}</td>
                        <td className="p-4 font-medium">{fu.action_type}</td>
                        <td className="p-4">{fu.action_description || "—"}</td>
                        <td className="p-4">
                          {fu.due_date ? format(new Date(fu.due_date), "MMM d, yyyy") : "—"}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1">
                            <Badge variant={fu.completed ? "default" : "secondary"}>
                              {fu.completed ? "Completed" : "Pending"}
                            </Badge>
                            {fu.completed_at && (
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(fu.completed_at), "MMM d, yyyy")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {fu.notes || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {notes && (
        <TabsContent value="notes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Interview Notes</CardTitle>
              <CardDescription>
                General notes and observations from the interview
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{notes}</p>
            </CardContent>
          </Card>
        </TabsContent>
      )}
    </Tabs>
  )
}

