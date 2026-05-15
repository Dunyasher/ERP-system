import mongoose, { Schema, Document, Model } from 'mongoose';
import { generateSerialNumber } from '../utils/autoSerialNumber';
import { IStudent } from '../types/student';

export interface IStudentDocument extends IStudent, Document {
  calculatePendingFee(): number;
}

const studentSchema = new Schema<IStudentDocument>({
  srNo: {
    type: String,
    unique: true
  },
  collegeId: {
    type: Schema.Types.ObjectId,
    ref: 'College',
    required: true,
    index: true
  },
  admissionNo: {
    type: String
  },
  rollNo: {
    type: String
  },
  className: {
    type: String,
    trim: true
  },
  section: {
    type: String,
    trim: true
  },
  qrCode: {
    type: String,
    unique: true,
    sparse: true
  },
  biometric: {
    faceId: {
      type: String,
      sparse: true,
      select: false
    },
    fingerprintId: {
      type: String,
      sparse: true,
      select: false
    },
    faceTemplate: {
      type: String,
      select: false
    },
    fingerprintTemplate: {
      type: String,
      select: false
    },
    enrolledAt: Date,
    enrolledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  personalInfo: {
    fullName: {
      type: String,
      required: true
    },
    dateOfBirth: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    photo: String,
    bloodGroup: String,
    nationality: String
  },
  contactInfo: {
    phone: String,
    email: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  parentInfo: {
    fatherName: String,
    fatherPhone: String,
    fatherOccupation: String,
    motherName: String,
    motherPhone: String,
    motherOccupation: String,
    guardianName: String,
    guardianPhone: String,
    guardianRelation: String
  },
  academicInfo: {
    instituteType: {
      type: String,
      enum: ['school', 'college', 'academy', 'short_course'],
      required: true
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: 'Course'
    },
    courses: [{
      courseId: {
        type: Schema.Types.ObjectId,
        ref: 'Course',
        required: true
      },
      enrolledDate: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['active', 'completed', 'dropped'],
        default: 'active'
      }
    }],
    session: String,
    admissionDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'graduated', 'transferred'],
      default: 'active'
    },
    admittedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    admittedByName: {
      type: String
    }
  },
  feeInfo: {
    admissionFee: {
      type: Number,
      default: 0
    },
    totalFee: Number,
    paidFee: {
      type: Number,
      default: 0
    },
    pendingFee: Number,
    remainingFee: Number,
    feeStructureId: {
      type: Schema.Types.ObjectId,
      ref: 'FeeStructure'
    }
  }
}, {
  timestamps: true
});

// Compound index to ensure admissionNo is unique per college
studentSchema.index({ admissionNo: 1, collegeId: 1 }, { unique: true, sparse: true });

// Generate SR No and Admission No before saving
studentSchema.pre('save', async function(this: IStudentDocument, next) {
  try {
    if (!this.srNo) {
      try {
        this.srNo = await (generateSerialNumber as any)('STU');
      } catch (srError) {
        console.error('Error generating SR No:', srError);
        this.srNo = `STU-${Date.now().toString().slice(-6)}`;
      }
    }
    if (!this.admissionNo) {
      try {
        this.admissionNo = await (generateSerialNumber as any)('ADM');
      } catch (admError) {
        console.error('Error generating Admission No:', admError);
        this.admissionNo = `ADM-${Date.now().toString().slice(-6)}`;
      }
    }
    next();
  } catch (error) {
    console.error('Error in student pre-save hook:', error);
    next();
  }
});

// Calculate pending fee and remaining fee
studentSchema.methods.calculatePendingFee = function(this: IStudentDocument) {
  if (!this.feeInfo) {
    this.feeInfo = {
      admissionFee: 0,
      totalFee: 0,
      paidFee: 0,
      pendingFee: 0,
      remainingFee: 0
    };
  }
  const totalFee = this.feeInfo.totalFee || 0;
  const paidFee = this.feeInfo.paidFee || 0;
  const admissionFee = this.feeInfo.admissionFee || 0;
  
  this.feeInfo.pendingFee = totalFee - paidFee;
  this.feeInfo.remainingFee = totalFee + admissionFee - paidFee;
  return this.feeInfo.pendingFee;
};

const Student: Model<IStudentDocument> = mongoose.models.Student || mongoose.model<IStudentDocument>('Student', studentSchema);
export default Student;
