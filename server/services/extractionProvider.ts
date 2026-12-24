import { GoogleGenAI, Type } from '@google/genai';
import fs from 'node:fs';
import {
  CLINICAL_EXTRACTION_SCHEMA_VERSION,
  DOCUMENT_CLASSIFICATIONS,
  type DocumentClassification,
  type StructuredClinicalExtraction,
} from '../../src/types/clinicalCases';

export interface ExtractionContext {
  documentId: string;
  originalFilename: string;
  mimeType: string;
  filePath: string;
  caseMode: 'educational_demo' | 'authorized_patient';
  manualClassification?: DocumentClassification;
  syntheticTextHint?: string;
}

export interface ExtractionProviderResult {
  provider: string;
  model: string;
  schemaVersion: string;
  extraction: StructuredClinicalExtraction;
}

export interface ClinicalDocumentExtractionProvider {
  readonly providerId: string;
  readonly modelId: string;
  classifyAndExtract(ctx: ExtractionContext): Promise<ExtractionProviderResult>;
}

function getEnvConfig() {
  return {
    geminiDemoEnabled: process.env.GEMINI_DEMO_EXTRACTION_ENABLED !== 'false',
    allowRealPatientGemini: process.env.ALLOW_REAL_PATIENT_GEMINI_UPLOADS === 'true',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-helium',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    approvedClinicalEndpoint: process.env.APPROVED_CLINICAL_EXTRACTION_URL || '',
  };
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    schemaVersion: { type: Type.STRING },
    documentClassification: {
      type: Type.STRING,
      enum: [...DOCUMENT_CLASSIFICATIONS],
    },
    classificationUncertain: { type: Type.BOOLEAN },
    documentDate: { type: Type.STRING },
    pageCount: { type: Type.NUMBER },
    patientInfo: {
      type: Type.OBJECT,
      properties: {
        patientId: { type: Type.STRING },
        name: { type: Type.STRING },
        age: { type: Type.NUMBER, nullable: true },
        sex: { type: Type.STRING, nullable: true },
        admissionDate: { type: Type.STRING },
        encounterDate: { type: Type.STRING },
        department: { type: Type.STRING },
      },
      required: ['patientId', 'name', 'admissionDate', 'encounterDate', 'department'],
    },
    clinicalHistory: {
      type: Type.OBJECT,
      properties: {
        recordedDiagnosis: { type: Type.STRING },
        symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
        chiefComplaints: { type: Type.ARRAY, items: { type: Type.STRING } },
        medicalHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
        surgicalHistory: { type: Type.ARRAY, items: { type: Type.STRING } },
        existingConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
        allergies: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'recordedDiagnosis',
        'symptoms',
        'chiefComplaints',
        'medicalHistory',
        'surgicalHistory',
        'existingConditions',
        'allergies',
      ],
    },
    vitalObservations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          observationType: { type: Type.STRING },
          rawValue: { type: Type.STRING },
          normalizedValue: { type: Type.STRING },
          unit: { type: Type.STRING },
          originalWrittenValue: { type: Type.STRING },
          observedDate: { type: Type.STRING },
          observedTime: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'observationType',
          'rawValue',
          'normalizedValue',
          'unit',
          'originalWrittenValue',
          'observedDate',
          'observedTime',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    nursingObservations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          observationType: { type: Type.STRING },
          summary: { type: Type.STRING },
          observedDate: { type: Type.STRING },
          observedTime: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'observationType',
          'summary',
          'observedDate',
          'observedTime',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    medicationOrders: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          medicationName: { type: Type.STRING },
          brand: { type: Type.STRING },
          strength: { type: Type.STRING },
          dose: { type: Type.STRING },
          unit: { type: Type.STRING },
          route: { type: Type.STRING },
          frequency: { type: Type.STRING },
          prescribedStartDate: { type: Type.STRING },
          prescribedEndDate: { type: Type.STRING },
          prescriber: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'medicationName',
          'dose',
          'unit',
          'route',
          'frequency',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    medicationAdministrations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          medicationName: { type: Type.STRING },
          dose: { type: Type.STRING },
          unit: { type: Type.STRING },
          route: { type: Type.STRING },
          administeredDate: { type: Type.STRING },
          administeredTime: { type: Type.STRING },
          administrationStatus: {
            type: Type.STRING,
            enum: [
              'Prescribed',
              'Administered',
              'Missed',
              'Held',
              'Discontinued',
              'Refused',
              'Unclear',
              'Not documented',
            ],
          },
          operatorId: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'medicationName',
          'administrationStatus',
          'administeredDate',
          'administeredTime',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    treatmentsAndProcedures: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          intervention: { type: Type.STRING },
          procedureName: { type: Type.STRING },
          treatmentDate: { type: Type.STRING },
          bodyRegion: { type: Type.STRING },
          laterality: { type: Type.STRING },
          anatomicalStructure: { type: Type.STRING },
          deviceUsed: { type: Type.STRING },
          castDetails: { type: Type.STRING },
          surgicalDetails: { type: Type.STRING },
          followUpInstructions: { type: Type.STRING },
          documentedDurationDays: { type: Type.NUMBER, nullable: true },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'intervention',
          'procedureName',
          'treatmentDate',
          'bodyRegion',
          'laterality',
          'anatomicalStructure',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    intakeAndOutput: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          kind: { type: Type.STRING, enum: ['oral_intake', 'iv_fluid', 'urine_output', 'other_output'] },
          value: { type: Type.STRING },
          unit: { type: Type.STRING },
          interval: { type: Type.STRING },
          observedDate: { type: Type.STRING },
          observedTime: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: [
          'id',
          'kind',
          'value',
          'unit',
          'observedDate',
          'observedTime',
          'sourcePage',
          'sourceSnippet',
          'confidence',
          'verificationStatus',
        ],
      },
    },
    recoveryObservations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          metric: { type: Type.STRING },
          observation: { type: Type.STRING },
          observedDate: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
          sourceSnippet: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low', 'unreadable', 'missing'] },
          verificationStatus: {
            type: Type.STRING,
            enum: ['pending', 'verified', 'corrected', 'rejected', 'uncertain'],
          },
        },
        required: ['id', 'metric', 'observation', 'observedDate', 'sourcePage', 'sourceSnippet', 'confidence', 'verificationStatus'],
      },
    },
    anatomicalTargets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          structureName: { type: Type.STRING },
          system: { type: Type.STRING },
          laterality: { type: Type.STRING },
          region: { type: Type.STRING },
          finding: { type: Type.STRING },
          sourcePage: { type: Type.NUMBER },
        },
        required: ['structureName', 'system', 'laterality', 'region', 'finding', 'sourcePage'],
      },
    },
    extractionNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'schemaVersion',
    'documentClassification',
    'classificationUncertain',
    'documentDate',
    'pageCount',
    'patientInfo',
    'clinicalHistory',
    'vitalObservations',
    'nursingObservations',
    'medicationOrders',
    'medicationAdministrations',
    'treatmentsAndProcedures',
    'intakeAndOutput',
    'recoveryObservations',
    'anatomicalTargets',
    'extractionNotes',
  ],
};

export class GeminiDemoExtractionProvider implements ClinicalDocumentExtractionProvider {
  readonly providerId = 'GeminiDemoExtractionProvider';
  readonly modelId: string;
  private readonly apiKey: string;

  constructor() {
    const cfg = getEnvConfig();
    this.modelId = cfg.geminiModel;
    this.apiKey = cfg.geminiApiKey;
  }

  async classifyAndExtract(ctx: ExtractionContext): Promise<ExtractionProviderResult> {
    const cfg = getEnvConfig();
    if (!cfg.geminiDemoEnabled) {
      throw new Error('Gemini demo extraction is disabled by server configuration.');
    }
    if (ctx.caseMode === 'authorized_patient' && !cfg.allowRealPatientGemini) {
      throw new Error(
        'Real patient uploads to Gemini Developer API are disabled (ALLOW_REAL_PATIENT_GEMINI_UPLOADS=false). Use Educational Demo mode or configure an ApprovedClinicalExtractionProvider.'
      );
    }
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY is not configured on the server.');
    }

    const supportedMimes = new Set([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
    if (!supportedMimes.has(ctx.mimeType)) {
      throw new Error(`Unsupported MIME type for Gemini multimodal extraction: ${ctx.mimeType}`);
    }

    const bytes = fs.readFileSync(ctx.filePath);
    const base64Data = bytes.toString('base64');

    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    const prompt = [
      'You are an educational medical document parser for synthetic/de-identified records.',
      'Strict rules:',
      '1. Classify the document accurately into one of the allowed categories; do NOT assume every document is a prescription.',
      '2. Preserve each timestamped observation separately (morning/evening/night shifts, exact dates & times). Never combine readings from different times.',
      '3. Separate Medication Orders (prescriptions) from Medication Administrations (nursing records showing a drug was given/held/missed).',
      '4. Never invent missing values, dosages, frequencies, or diagnoses. Do not treat blank fields as zero.',
      '5. If handwriting or text is unclear, set confidence to "low" or "unreadable" and verificationStatus to "uncertain".',
      `6. Set schemaVersion to "${CLINICAL_EXTRACTION_SCHEMA_VERSION}".`,
      ctx.manualClassification
        ? `User suggested classification: ${ctx.manualClassification}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: this.modelId,
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType: ctx.mimeType, data: base64Data } },
            { text: prompt },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        temperature: 0.1,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Gemini returned an empty extraction response.');
    }

    let parsed: StructuredClinicalExtraction;
    try {
      parsed = JSON.parse(rawText) as StructuredClinicalExtraction;
    } catch {
      throw new Error('Gemini returned invalid JSON that failed schema parsing.');
    }

    parsed.schemaVersion = CLINICAL_EXTRACTION_SCHEMA_VERSION;
    return {
      provider: this.providerId,
      model: this.modelId,
      schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
      extraction: parsed,
    };
  }
}

export class MockExtractionProvider implements ClinicalDocumentExtractionProvider {
  readonly providerId = 'MockExtractionProvider';
  readonly modelId = 'mock-clinical-parser-v1';

  async classifyAndExtract(ctx: ExtractionContext): Promise<ExtractionProviderResult> {
    const nameLower = (ctx.originalFilename + ' ' + (ctx.syntheticTextHint || '')).toLowerCase();

    if (nameLower.includes('ambiguous') || nameLower.includes('unclear')) {
      return {
        provider: this.providerId,
        model: this.modelId,
        schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
        extraction: {
          schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
          documentClassification: ctx.manualClassification ?? 'Medical Prescription',
          classificationUncertain: false,
          documentDate: '2026-12-20',
          pageCount: 1,
          patientInfo: {
            patientId: 'SYNTH-AMB-05',
            name: 'Synthetic Alias E',
            age: 41,
            sex: null,
            admissionDate: '',
            encounterDate: '2026-12-20',
            department: 'Outpatient Clinic',
          },
          clinicalHistory: {
            recordedDiagnosis: 'Handwritten prescription (partial legibility)',
            symptoms: ['Pain'],
            chiefComplaints: ['Unclear handwritten entry'],
            medicalHistory: [],
            surgicalHistory: [],
            existingConditions: [],
            allergies: [],
          },
          vitalObservations: [],
          nursingObservations: [],
          medicationOrders: [
            {
              id: 'med-ord-unclear-1',
              medicationName: 'Amox... (unclear handwriting)',
              brand: '',
              strength: '',
              dose: '',
              unit: '',
              route: 'Oral',
              frequency: 'Unclear',
              prescribedStartDate: '2026-12-20',
              prescribedEndDate: '',
              prescriber: 'Dr. Synthetic',
              sourcePage: 1,
              sourceSnippet: 'Rx: Amox [illegible smudge] PO [unclear]',
              confidence: 'unreadable',
              verificationStatus: 'uncertain',
            },
          ],
          medicationAdministrations: [],
          treatmentsAndProcedures: [],
          intakeAndOutput: [],
          recoveryObservations: [],
          anatomicalTargets: [],
          extractionNotes: [
            'Medication name and dose are illegible in handwriting; marked unreadable for mandatory manual verification. No dose was inferred.',
          ],
        },
      };
    }

    if (nameLower.includes('dental') || nameLower.includes('cavity') || nameLower.includes('tooth')) {
      return {
        provider: this.providerId,
        model: this.modelId,
        schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
        extraction: {
          schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
          documentClassification: ctx.manualClassification ?? 'Dental Record',
          classificationUncertain: false,
          documentDate: '2026-12-19',
          pageCount: 1,
          patientInfo: {
            patientId: 'SYNTH-DEN-03',
            name: 'Synthetic Dental Alias C',
            age: 28,
            sex: null,
            admissionDate: '',
            encounterDate: '2026-12-19',
            department: 'Dental Clinic',
          },
          clinicalHistory: {
            recordedDiagnosis: 'Occlusal dentin caries on lower right first molar (#46)',
            symptoms: ['Cold sensitivity on chewing'],
            chiefComplaints: ['Localized toothache lower right'],
            medicalHistory: [],
            surgicalHistory: [],
            existingConditions: [],
            allergies: ['None documented'],
          },
          vitalObservations: [],
          nursingObservations: [],
          medicationOrders: [],
          medicationAdministrations: [],
          treatmentsAndProcedures: [
            {
              id: 'trt-den-1',
              intervention: 'Caries excavation and composite restoration',
              procedureName: 'Composite Filling',
              treatmentDate: '2026-12-19',
              bodyRegion: 'head',
              laterality: 'right',
              anatomicalStructure: 'Lower right first molar (#46) / Mandible',
              deviceUsed: 'Composite resin restoration',
              castDetails: '',
              surgicalDetails: '',
              followUpInstructions: 'Dental review in 14 days if sensitivity persists.',
              documentedDurationDays: 14,
              sourcePage: 1,
              sourceSnippet: 'Tooth #46 occlusal dentin caries -> composite filling placed.',
              confidence: 'high',
              verificationStatus: 'pending',
            },
          ],
          intakeAndOutput: [],
          recoveryObservations: [
            {
              id: 'rec-den-1',
              metric: 'Localized tooth sensitivity',
              observation: 'Mild post-restoration sensitivity expected to settle over 1-2 weeks.',
              observedDate: '2026-12-19',
              sourcePage: 1,
              sourceSnippet: 'Follow-up planned in 14 days.',
              confidence: 'high',
              verificationStatus: 'pending',
            },
          ],
          anatomicalTargets: [
            {
              structureName: 'Lower right first molar (#46) Jaw',
              system: 'mouth_throat',
              laterality: 'right',
              region: 'head',
              finding: 'Occlusal dentin cavity restored with composite filling',
              sourcePage: 1,
            },
          ],
          extractionNotes: ['Dental-focused record: unrelated systemic vitals not requested.'],
        },
      };
    }

    if (nameLower.includes('fracture') || nameLower.includes('ortho') || nameLower.includes('xray')) {
      return {
        provider: this.providerId,
        model: this.modelId,
        schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
        extraction: {
          schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
          documentClassification: ctx.manualClassification ?? 'Orthopedic Record',
          classificationUncertain: false,
          documentDate: '2026-12-15',
          pageCount: 1,
          patientInfo: {
            patientId: 'SYNTH-ORT-02',
            name: 'Synthetic Ortho Alias B',
            age: 34,
            sex: 'male',
            admissionDate: '2026-12-15',
            encounterDate: '2026-12-15',
            department: 'Orthopedics',
          },
          clinicalHistory: {
            recordedDiagnosis: 'Closed non-displaced fracture of distal left radius',
            symptoms: ['Left wrist swelling', 'Localized pain'],
            chiefComplaints: ['Fall on outstretched left hand'],
            medicalHistory: [],
            surgicalHistory: [],
            existingConditions: [],
            allergies: [],
          },
          vitalObservations: [
            {
              id: 'vit-ort-1',
              observationType: 'Pain Score',
              rawValue: '6/10',
              normalizedValue: '6',
              unit: '/10',
              originalWrittenValue: 'Pain 6/10',
              observedDate: '2026-12-15',
              observedTime: '14:20',
              sourcePage: 1,
              sourceSnippet: 'Pain score 6/10 at presentation',
              confidence: 'high',
              verificationStatus: 'pending',
            },
          ],
          nursingObservations: [],
          medicationOrders: [],
          medicationAdministrations: [],
          treatmentsAndProcedures: [
            {
              id: 'trt-ort-1',
              intervention: 'Below-elbow plaster cast immobilization',
              procedureName: 'Plaster Cast Application',
              treatmentDate: '2026-12-15',
              bodyRegion: 'chest',
              laterality: 'left',
              anatomicalStructure: 'Left Radius',
              deviceUsed: 'Plaster Cast',
              castDetails: 'Below-elbow plaster cast applied to left forearm',
              surgicalDetails: '',
              followUpInstructions: 'Repeat X-ray at 4 weeks; keep cast dry.',
              documentedDurationDays: 42,
              sourcePage: 1,
              sourceSnippet: 'Closed non-displaced distal left radius fracture. Below-elbow plaster cast for 42 days.',
              confidence: 'high',
              verificationStatus: 'pending',
            },
          ],
          intakeAndOutput: [],
          recoveryObservations: [
            {
              id: 'rec-ort-1',
              metric: 'Immobilization plan',
              observation: 'Documented 42-day cast immobilization plan; no internal rod/plate documented.',
              observedDate: '2026-12-15',
              sourcePage: 1,
              sourceSnippet: 'Plan: 6 weeks (42 days) plaster cast.',
              confidence: 'high',
              verificationStatus: 'pending',
            },
          ],
          anatomicalTargets: [
            {
              structureName: 'Left Radius',
              system: 'skeleton',
              laterality: 'left',
              region: 'chest',
              finding: 'Non-displaced distal fracture immobilized in plaster cast',
              sourcePage: 1,
            },
          ],
          extractionNotes: ['No surgical implants documented; only plaster cast immobilization recorded.'],
        },
      };
    }

    // Default: Synthetic handwritten nursing progress record (Example A)
    return {
      provider: this.providerId,
      model: this.modelId,
      schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
      extraction: {
        schemaVersion: CLINICAL_EXTRACTION_SCHEMA_VERSION,
        documentClassification: ctx.manualClassification ?? 'Nursing Progress Notes',
        classificationUncertain: false,
        documentDate: '2026-12-20',
        pageCount: 1,
        patientInfo: {
          patientId: 'SYNTH-NUR-01',
          name: 'Synthetic Patient Alias A',
          age: 58,
          sex: 'female',
          admissionDate: '2026-12-19',
          encounterDate: '2026-12-20',
          department: 'General Medical Ward',
        },
        clinicalHistory: {
          recordedDiagnosis: 'Community-acquired lower respiratory tract infection (synthetic demo)',
          symptoms: ['Mild cough', 'Low-grade fever'],
          chiefComplaints: ['Shortness of breath on exertion'],
          medicalHistory: ['Hypertension'],
          surgicalHistory: [],
          existingConditions: ['Hypertension'],
          allergies: ['No known drug allergies'],
        },
        vitalObservations: [
          {
            id: 'vit-nur-1',
            observationType: 'Systolic BP',
            rawValue: '128',
            normalizedValue: '128',
            unit: 'mmHg',
            originalWrittenValue: 'BP 128/80 (Morning 08:00)',
            observedDate: '2026-12-20',
            observedTime: '08:00',
            sourcePage: 1,
            sourceSnippet: '08:00 Morning Shift - BP 128/80 mmHg, PR 82/min, SpO2 96%',
            confidence: 'high',
            verificationStatus: 'pending',
          },
          {
            id: 'vit-nur-2',
            observationType: 'Diastolic BP',
            rawValue: '80',
            normalizedValue: '80',
            unit: 'mmHg',
            originalWrittenValue: 'BP 128/80 (Morning 08:00)',
            observedDate: '2026-12-20',
            observedTime: '08:00',
            sourcePage: 1,
            sourceSnippet: '08:00 Morning Shift - BP 128/80 mmHg',
            confidence: 'high',
            verificationStatus: 'pending',
          },
          {
            id: 'vit-nur-3',
            observationType: 'SpO2',
            rawValue: '96',
            normalizedValue: '96',
            unit: '%',
            originalWrittenValue: 'SpO2 96% (08:00)',
            observedDate: '2026-12-20',
            observedTime: '08:00',
            sourcePage: 1,
            sourceSnippet: '08:00 Morning Shift - SpO2 96%',
            confidence: 'high',
            verificationStatus: 'pending',
          },
          {
            id: 'vit-nur-4',
            observationType: 'Systolic BP',
            rawValue: '122',
            normalizedValue: '122',
            unit: 'mmHg',
            originalWrittenValue: 'BP 122/78 (Evening 16:00 - handwritten)',
            observedDate: '2026-12-20',
            observedTime: '16:00',
            sourcePage: 1,
            sourceSnippet: '16:00 Evening Shift - BP 122/78, Temp 37.1 C',
            confidence: 'medium',
            verificationStatus: 'pending',
          },
        ],
        nursingObservations: [
          {
            id: 'nur-obs-1',
            observationType: 'Consciousness & Oral Care',
            summary: 'Patient awake, conscious, responsive; oral care and position change performed.',
            observedDate: '2026-12-20',
            observedTime: '08:30',
            sourcePage: 1,
            sourceSnippet: '08:30 Awake/responsive, oral care given, left lateral position change.',
            confidence: 'high',
            verificationStatus: 'pending',
          },
          {
            id: 'nur-obs-2',
            observationType: 'Feeding & Mobility',
            summary: 'Soft oral diet tolerated well; assisted bedside sitting.',
            observedDate: '2026-12-20',
            observedTime: '13:00',
            sourcePage: 1,
            sourceSnippet: '13:00 Oral feeding tolerated, no fresh complaints.',
            confidence: 'high',
            verificationStatus: 'pending',
          },
        ],
        medicationOrders: [],
        medicationAdministrations: [
          {
            id: 'med-adm-1',
            medicationName: 'Paracetamol',
            dose: '500',
            unit: 'mg',
            route: 'Oral',
            administeredDate: '2026-12-20',
            administeredTime: '09:00',
            administrationStatus: 'Administered',
            operatorId: 'RN-Demo-02',
            sourcePage: 1,
            sourceSnippet: '09:00 Tab Paracetamol 500mg PO given',
            confidence: 'high',
            verificationStatus: 'pending',
          },
        ],
        treatmentsAndProcedures: [
          {
            id: 'trt-nur-1',
            intervention: 'Chest physiotherapy and oral hydration support',
            procedureName: 'Respiratory Supportive Care',
            treatmentDate: '2026-12-20',
            bodyRegion: 'chest',
            laterality: 'bilateral',
            anatomicalStructure: 'Lungs',
            deviceUsed: '',
            castDetails: '',
            surgicalDetails: '',
            followUpInstructions: 'Continue SpO2 monitoring every shift.',
            documentedDurationDays: null,
            sourcePage: 1,
            sourceSnippet: 'Chest physiotherapy & hydration encouraged.',
            confidence: 'high',
            verificationStatus: 'pending',
          },
        ],
        intakeAndOutput: [
          {
            id: 'io-1',
            kind: 'urine_output',
            value: '950',
            unit: 'mL',
            interval: '12h shift',
            observedDate: '2026-12-20',
            observedTime: '20:00',
            sourcePage: 1,
            sourceSnippet: 'Urine output 950 mL over 12h shift',
            confidence: 'high',
            verificationStatus: 'pending',
          },
        ],
        recoveryObservations: [
          {
            id: 'rec-nur-1',
            metric: 'Clinical stability',
            observation: 'Afebrile by evening shift; oral intake improving.',
            observedDate: '2026-12-20',
            sourcePage: 1,
            sourceSnippet: '20:00 Stable, sleeping comfortably.',
            confidence: 'high',
            verificationStatus: 'pending',
          },
        ],
        anatomicalTargets: [
          {
            structureName: 'Lungs',
            system: 'organs',
            laterality: 'bilateral',
            region: 'chest',
            finding: 'Lower respiratory tract observation; SpO2 96%',
            sourcePage: 1,
          },
        ],
        extractionNotes: [
          'Educational demonstration extraction from synthetic nursing progress sheet. Separate shift timestamps preserved.',
        ],
      },
    };
  }
}

export class ApprovedClinicalExtractionProvider implements ClinicalDocumentExtractionProvider {
  readonly providerId = 'ApprovedClinicalExtractionProvider';
  readonly modelId = 'unconfigured';

  async classifyAndExtract(): Promise<ExtractionProviderResult> {
    throw new Error(
      'ApprovedClinicalExtractionProvider is not configured or enabled for this deployment.'
    );
  }
}

export function resolveExtractionProvider(
  preferredProvider?: 'gemini' | 'mock' | 'approved'
): ClinicalDocumentExtractionProvider {
  const cfg = getEnvConfig();
  if (preferredProvider === 'approved') {
    return new ApprovedClinicalExtractionProvider();
  }
  if (preferredProvider === 'mock') {
    return new MockExtractionProvider();
  }
  if (cfg.geminiDemoEnabled && cfg.geminiApiKey) {
    return new GeminiDemoExtractionProvider();
  }
  return new MockExtractionProvider();
}
