/**
 * Remove Book 1, Book 2, Book 3, Book 4 courses and all related data everywhere.
 * Run: node backend/scripts/removeBookClasses.js
 */

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const Course = require('../models/Course');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Lesson = require('../models/Lesson');
const Teacher = require('../models/Teacher');
const { FeeStructure } = require('../models/Fee');
const Category = require('../models/Category');

const run = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/education-erp';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    // 1. Find all Book 1, 2, 3, 4 courses
    const courses = await Course.find({
      $or: [
        { name: { $regex: /^book\s*1$/i } },
        { name: { $regex: /^book\s*2$/i } },
        { name: { $regex: /^book\s*3$/i } },
        { name: { $regex: /^book\s*4$/i } }
      ]
    });

    if (courses.length === 0) {
      console.log('ℹ️  No Book 1, 2, 3, or 4 courses found. Nothing to remove.');
      process.exit(0);
      return;
    }

    const courseIds = courses.map((c) => c._id);
    const courseNames = courses.map((c) => c.name).join(', ');
    console.log(`📋 Found ${courses.length} course(s) to remove: ${courseNames}`);

    // 2. Unenroll students
    const studentsResult = await Student.updateMany(
      { 'academicInfo.courseId': { $in: courseIds } },
      {
        $unset: { 'academicInfo.courseId': '' },
        $set: {
          'academicInfo.className': '',
          'academicInfo.status': 'active'
        }
      }
    );
    if (studentsResult.modifiedCount > 0) {
      console.log(`   ✅ Unenrolled ${studentsResult.modifiedCount} student(s)`);
    }

    // 3. Delete attendance records
    const attendanceResult = await Attendance.deleteMany({ courseId: { $in: courseIds } });
    if (attendanceResult.deletedCount > 0) {
      console.log(`   ✅ Deleted ${attendanceResult.deletedCount} attendance record(s)`);
    }

    // 4. Delete lessons
    const lessonResult = await Lesson.deleteMany({ courseId: { $in: courseIds } });
    if (lessonResult.deletedCount > 0) {
      console.log(`   ✅ Deleted ${lessonResult.deletedCount} lesson(s)`);
    }

    // 5. Clear courseId from fee structures
    const feeResult = await FeeStructure.updateMany(
      { courseId: { $in: courseIds } },
      { $unset: { courseId: '' } }
    );
    if (feeResult.modifiedCount > 0) {
      console.log(`   ✅ Cleared course from ${feeResult.modifiedCount} fee structure(s)`);
    }

    // 6. Remove courses from teacher employment
    const teacherResult = await Teacher.updateMany(
      { 'employment.courses': { $in: courseIds } },
      { $pull: { 'employment.courses': { $in: courseIds } } }
    );
    if (teacherResult.modifiedCount > 0) {
      console.log(`   ✅ Removed course from ${teacherResult.modifiedCount} teacher(s)`);
    }

    // 7. Delete the courses
    const deleteResult = await Course.deleteMany({ _id: { $in: courseIds } });
    console.log(`   ✅ Deleted ${deleteResult.deletedCount} course(s)`);

    // 8. Remove categories named Book 1, Book 2, Book 3, Book 4
    const categories = await Category.find({
      name: { $in: ['Book 1', 'Book 2', 'Book 3', 'Book 4', 'book 1', 'book 2', 'book 3', 'book 4'] }
    });
    if (categories.length > 0) {
      const catIds = categories.map((c) => c._id);
      await Category.deleteMany({ _id: { $in: catIds } });
      console.log(`   ✅ Deleted ${categories.length} category(ies): ${categories.map((c) => c.name).join(', ')}`);
    }

    console.log('\n✅ Done. Book 1–4 courses and related data removed.');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

run();
