import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { DollarSign } from "lucide-react";

export default async function FinancePage() {
  const session = await auth();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Finance</h1>
        <p className="mt-1 text-gray-500">
          View fine records, record payments, and export reports.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-gray-400" />
            Payment Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <DollarSign className="h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">
              Warning-only pilot
            </h3>
            <p className="mt-1 text-sm text-gray-500 max-w-sm">
              Payment processing is not yet enabled. The current phase
              issues warnings only. Payment records will appear here
              once the college approves fine collection.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

