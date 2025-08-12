"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface FileItem {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  mimeType: string;
  category: string;
  description?: string;
  uploadedAt: string;
  uploadedBy?: string;
  presignedUrl?: string;
}

export default function PatientDocumentsPage() {
  const params = useParams<{ patientId: string }>();
  const patientId = params?.patientId;

  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!patientId) return;
      setLoading(true);
      setError(null);
      try {
        const url = `/api/media/patient-files?tenantId=default&patientId=${encodeURIComponent(
          patientId as string
        )}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load files");
        setFiles((data.files || []) as FileItem[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [patientId]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Patient Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <p>Loading...</p>}
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {!loading && !error && files.length === 0 && (
            <p className="text-sm text-muted-foreground">No documents found for this patient.</p>
          )}
          {!loading && !error && files.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-2 pr-4">File</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Uploaded</th>
                    <th className="py-2 pr-4">Size</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((f) => (
                    <tr key={f.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">
                        <div className="font-medium">{f.fileName}</div>
                        {f.description && (
                          <div className="text-muted-foreground">{f.description}</div>
                        )}
                      </td>
                      <td className="py-2 pr-4">{f.category}</td>
                      <td className="py-2 pr-4">{new Date(f.uploadedAt).toLocaleString()}</td>
                      <td className="py-2 pr-4">{Math.round((f.fileSize || 0) / 1024)} KB</td>
                      <td className="py-2 pr-4">
                        {/* For secure access, a separate call can fetch presigned URL as needed */}
                        <Button
                          size="sm"
                          onClick={async () => {
                            if (f.presignedUrl) {
                              window.open(f.presignedUrl, '_blank');
                            }
                          }}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 