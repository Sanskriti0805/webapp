"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface PatientItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

export default function RecordsSearchPage() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<PatientItem[]>([]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/patients/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data?.data || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Optional: initial empty state
  }, []);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Search Patients</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="Search by name, email, or phone"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading && q.trim()) {
                  handleSearch();
                }
              }}
            />
            <Button onClick={handleSearch} disabled={loading || !q.trim()} className="min-h-[44px]">
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y border rounded">
              {results.map((p) => (
                <div key={p.id} className="px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-sm text-muted-foreground truncate">{p.email} • {p.phone}</div>
                  </div>
                  <Link href={`/doctor/dashboard/records/${p.id}`} className="flex-shrink-0">
                    <Button variant="secondary" className="min-h-[44px] w-full sm:w-auto">View documents</Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
