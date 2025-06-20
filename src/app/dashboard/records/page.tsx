import { redirect } from "next/navigation";

const MedicalRecordsPage: React.FC = () => {
  redirect("/dashboard/records/history");
};

export default MedicalRecordsPage;
