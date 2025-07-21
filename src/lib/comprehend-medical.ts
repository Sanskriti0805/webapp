import AWS from "aws-sdk";

// AWS Config (credentials and region should be set in environment variables)
AWS.config.update({
  // accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  // secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  // region: process.env.AWS_REGION,

  accessKeyId: 'AKIAWFIPSVCNB426XRZA',
  secretAccessKey: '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',
  region: 'us-east-1' // Default region if not set
});

const comprehendMedical = new AWS.ComprehendMedical();

export interface ComprehendMedicalEntity {
  Id: number;
  Text: string;
  Category: string;
  Type: string;
  Score: number;
  BeginOffset: number;
  EndOffset: number;
  Traits?: Array<{ Name: string; Score: number }>;
  Attributes?: Array<any>;
}

export async function detectMedicalEntities(text: string): Promise<ComprehendMedicalEntity[]> {
  const awsResult = await comprehendMedical.detectEntitiesV2({ Text: text }).promise();
  // Only keep anatomy and important medical terms
  return (awsResult.Entities as ComprehendMedicalEntity[]).filter(entity =>
    entity.Category === "ANATOMY" &&
    (
      entity.Type === "SYSTEM_ORGAN_SITE" ||
      entity.Text.toLowerCase().includes("muscle")
    )
  );
} 