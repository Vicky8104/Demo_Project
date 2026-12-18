// import FinalSubmission from "../models/FinalSubmission.js";
// import { createPDF } from "../utils/pdfGenerator.js";
// import cloudinary from "../config/cloudinary.js";
// import streamifier from "streamifier";
// import CounselingConfig from "../models/CounselingConfig.js";
// import Selection from "../models/Selections.js";
// import mongoose from "mongoose";



// // ========================================
// // ✅ CHECK API
// // ========================================
// export const checkSubmission = async (req, res) => {
//   try {
//     const { email, post, area, subject } = req.body;

//     // const endDate = new Date(process.env.FORM_END);
//     // const now = new Date();
//     // const isClosed = now > endDate;

//     const config = await CounselingConfig.findOne({
//       post,
//       area,
//       subject
//     });
//     const now = new Date();
//     const isClosed =
//       !config ||
//       !config.isActive ||
//       now < new Date(config.startDate) ||
//       now > new Date(config.endDate);

//     const exists = await FinalSubmission.findOne({
//       email,
//       post,
//       area,
//       subject,
//     });

//     return res.json({
//       success: true,
//       submitted: !!exists,
//       pdfUrl: exists?.pdfUrl || null,
//       isClosed,
//     });

//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: "Check failed",
//     });
//   }
// };



// export const finalSubmit = async (req, res) => {
//   try {
//     const { selectionId, candidate, selectionData, schools, choices } = req.body;

//     // console.log("BODY:", req.body);
//     // console.log("selectionId:", selectionId);

//     // ========================================
//     // ✅ BASIC VALIDATION
//     // ========================================
//     if (!selectionId) {
//       return res.status(400).json({
//         success: false,
//         message: "Selection ID missing",
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(selectionId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid Selection ID",
//       });
//     }

//     if (!candidate || !selectionData || !choices) {
//       return res.status(400).json({
//         success: false,
//         message: "Incomplete data",
//       });
//     }

//     // ========================================
//     // ✅ CHECK SELECTION EXISTS
//     // ========================================
//     const existingSelection = await Selection.findById(selectionId);

//     if (!existingSelection) {
//       return res.status(404).json({
//         success: false,
//         message: "Selection not found",
//       });
//     }

//     // ========================================
//     // ✅ DATE / CONFIG CHECK
//     // ========================================
//     const config = await CounselingConfig.findOne({
//       post: selectionData?.post,
//       area: selectionData?.area,
//       subject: selectionData?.subject,
//     });

//     if (
//       !config ||
//       !config.isActive ||
//       new Date() < new Date(config.startDate) ||
//       new Date() > new Date(config.endDate)
//     ) {
//       return res.status(403).json({
//         success: false,
//         message: "Form date closed",
//       });
//     }

//     // ========================================
//     // ✅ DUPLICATE CHECK
//     // ========================================
//     const exists = await FinalSubmission.findOne({
//       email: candidate?.email,
//       post: selectionData?.post,
//       area: selectionData?.area,
//       subject: selectionData?.subject,
//     });

//     if (exists) {
//       return res.status(400).json({
//         success: false,
//         message: "Already submitted",
//         pdfUrl: exists.pdfUrl,
//       });
//     }

//     // ========================================
//     // ✅ PDF GENERATE
//     // ========================================
//     const pdfBuffer = await createPDF({
//       candidate,
//       selectionData,
//       schools,
//       choices,
//     });

//     // ========================================
//     // ✅ CLOUDINARY UPLOAD
//     // ========================================
//     const upload = await new Promise((resolve, reject) => {
//       const stream = cloudinary.uploader.upload_stream(
//         {
//           resource_type: "raw",
//           folder: "pdfs",
//           public_id: `${selectionData.post}${selectionData.area}${selectionData.subject}${selectionData.rollNo}180711.pdf`,
//         },
//         (err, result) => {
//           if (err) reject(err);
//           else resolve(result);
//         }
//       );

//       streamifier.createReadStream(pdfBuffer).pipe(stream);
//     });

//     // ========================================
//     // ✅ SAVE FINAL SUBMISSION
//     // ========================================
//     const saved = await FinalSubmission.create({
//       selectionId,

//       // candidate
//       candidateId: candidate?._id,
//       name: candidate?.name,
//       fatherName: candidate?.fatherName,
//       dob: candidate?.dob,
//       gender: candidate?.gender,
//       maritalStatus: candidate?.maritalStatus,
//       homeDistrict: candidate?.homeDistrict,
//       category: candidate?.category,
//       email: candidate?.email,
//       mobile: candidate?.mobile,
//       ifOther: candidate?.ifOther,

//       // selection
//       post: selectionData?.post,
//       area: selectionData?.area,
//       subject: selectionData?.subject,
//       rollNo: selectionData?.rollNo,
//       meritNo: selectionData?.meritNo,
//       selCategory: selectionData?.selCategory,
//       splCategory: selectionData?.splCategory,

//       // choices
//       choices,

//       // pdf
//       pdfUrl: upload.secure_url,

//       status: "submitted",
//     });

//     // ========================================
//     // ✅ UPDATE SELECTION STATUS
//     // ========================================
//     const updatedSelection = await Selection.findByIdAndUpdate(
//       selectionId,
//       { $set: { status: "Submitted" } },
//       {
//         returnDocument: "after",
//         runValidators: true,
//       }
//     );

//     // console.log("Updated Selection:", updatedSelection);

//     // ========================================
//     // ✅ FINAL RESPONSE
//     // ========================================
//     return res.json({
//       success: true,
//       message: "Form submitted successfully",
//       pdfUrl: upload.secure_url,
//       data: saved,
//     });

//   } catch (err) {
//     // console.log("FINAL ERROR:", err);

//     return res.status(500).json({
//       success: false,
//       message: err.message || "Error in final submit",
//     });
//   }
// };







import FinalSubmission from "../models/FinalSubmission.js";
import { createPDF } from "../utils/pdfGenerator.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";
import CounselingConfig from "../models/CounselingConfig.js";
import Selection from "../models/Selections.js";
import School from "../models/School.js";
import mongoose from "mongoose";

// ========================================
// CHECK SUBMISSION
// ========================================

export const checkSubmission = async (req, res) => {
  try {
    const { email, post, area, subject } = req.body;

    const config = await CounselingConfig.findOne({
      post,
      area,
      subject
    });

    const now = new Date();

    const isClosed =
      !config ||
      !config.isActive ||
      now < new Date(config.startDate) ||
      now > new Date(config.endDate);

    const exists = await FinalSubmission.findOne({
      email,
      post,
      area,
      subject
    });

    return res.json({
      success: true,
      submitted: !!exists,
      pdfUrl: exists?.pdfUrl || null,
      isClosed
    });

  } catch (err) {
    console.error("CHECK SUBMISSION ERROR:", err);

    return res.status(500).json({
      success: false,
      message: "Check failed"
    });
  }
};


// ========================================
// FINAL SUBMIT
// ========================================

export const finalSubmit = async (req, res) => {
  try {

    const {
      selectionId,
      candidate,
      selectionData,
      choices
    } = req.body;

    // ========================================
    // BASIC VALIDATION
    // ========================================

    if (!selectionId) {
      return res.status(400).json({
        success: false,
        message: "Selection ID missing"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(selectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Selection ID"
      });
    }

    if (
      !candidate ||
      !selectionData ||
      !Array.isArray(choices)
    ) {
      return res.status(400).json({
        success: false,
        message: "Incomplete data"
      });
    }

    // ========================================
    // MINIMUM SCHOOL VALIDATION
    // ========================================

    if (choices.length < 1) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one school"
      });
    }

    // ========================================
    // VALIDATE SELECTION
    // ========================================

    const existingSelection = await Selection.findById(
      selectionId
    );

    if (!existingSelection) {
      return res.status(404).json({
        success: false,
        message: "Selection not found"
      });
    }

    // ========================================
    // CONFIG / DATE CHECK
    // ========================================

    const config = await CounselingConfig.findOne({
      post: selectionData.post,
      area: selectionData.area,
      subject: selectionData.subject
    });

    if (
      !config ||
      !config.isActive ||
      new Date() < new Date(config.startDate) ||
      new Date() > new Date(config.endDate)
    ) {
      return res.status(403).json({
        success: false,
        message: "Form date closed"
      });
    }

    // ========================================
    // DUPLICATE SUBMISSION CHECK
    // ========================================

    const exists = await FinalSubmission.findOne({
      email: candidate.email,
      post: selectionData.post,
      area: selectionData.area,
      subject: selectionData.subject
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Already submitted",
        pdfUrl: exists.pdfUrl
      });
    }

    // ========================================
    // VALIDATE SCHOOL IDS
    // ========================================

    const selectedIds = choices.map(id => String(id));

    // Duplicate ID protection
    if (
      new Set(selectedIds).size !== selectedIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Duplicate school choices found"
      });
    }

    // Validate MongoDB ObjectIds
    if (
      selectedIds.some(
        id => !mongoose.Types.ObjectId.isValid(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid school ID"
      });
    }

    // ========================================
    // FETCH ONLY SELECTED SCHOOLS
    // ========================================

    const schoolDocuments = await School.find({
      _id: {
        $in: selectedIds
      },

      // IMPORTANT:
      // Agar School schema mein post, area, subject
      // fields hain toh unki matching bhi add karein.
    }).lean();

    // Check all IDs exist
    if (schoolDocuments.length !== selectedIds.length) {
      return res.status(400).json({
        success: false,
        message: "Some selected schools do not exist"
      });
    }

    // Preserve user preference order
    const selectedSchools = selectedIds.map(id => {

      return schoolDocuments.find(
        school => String(school._id) === id
      );

    });

    // Convert to names
    const selectedSchoolNames = selectedSchools.map(
      school => school.schoolName || school.name || ""
    );

    if (selectedSchoolNames.some(name => !name)) {
      return res.status(400).json({
        success: false,
        message: "School name missing"
      });
    }

    // ========================================
    // GENERATE PDF
    // ONLY SELECTED SCHOOLS
    // ========================================

    const pdfBuffer = await createPDF({
      candidate,
      selectionData,

      schools: selectedSchools,

      choices: selectedSchoolNames
    });

    // ========================================
    // CLOUDINARY UPLOAD
    // ========================================

//     const uniqueId = crypto.randomUUID();
// const timestamp = Date.now();

// const safeRollNo = String(
//   selectionData.rollNo || "NO-ROLL"
// ).replace(/[^a-zA-Z0-9_-]/g, "_");

// const pdfFileName =
//   `${safeRollNo}_${timestamp}_${uniqueId}.pdf`;


const uniqueId = crypto.randomUUID();
const timestamp = Date.now();

const safePost = String(selectionData.post || "NO-POST")
  .replace(/[^a-zA-Z0-9_-]/g, "_");

const safeArea = String(selectionData.area || "NO-AREA")
  .replace(/[^a-zA-Z0-9_-]/g, "_");

const safeSubject = String(selectionData.subject || "NO-SUBJECT")
  .replace(/[^a-zA-Z0-9_-]/g, "_");

const safeRollNo = String(selectionData.rollNo || "NO-ROLL")
  .replace(/[^a-zA-Z0-9_-]/g, "_");

const pdfFileName =
  `${safePost}_${safeArea}_${safeSubject}_${safeRollNo}_${timestamp}_${uniqueId}.pdf`;


    const upload = await new Promise((resolve, reject) => {

  const stream = cloudinary.uploader.upload_stream(
    {
      resource_type: "raw",
      folder: "pdfs",
      public_id: pdfFileName,
      overwrite: false
    },

    (err, result) => {
      if (err) reject(err);
      else resolve(result);
    }
  );

  streamifier
    .createReadStream(pdfBuffer)
    .pipe(stream);

});
    

    // const upload = await new Promise((resolve, reject) => {

    //   const stream = cloudinary.uploader.upload_stream(
    //     {
    //       resource_type: "raw",
    //       folder: "pdfs",

    //       public_id: `${selectionData.post}${selectionData.area}${selectionData.subject}${selectionData.rollNo}180711.pdf`
    //     },

    //     (err, result) => {
    //       if (err) {
    //         reject(err);
    //       } else {
    //         resolve(result);
    //       }
    //     }
    //   );

    //   streamifier
    //     .createReadStream(pdfBuffer)
    //     .pipe(stream);

    // });

    // ========================================
    // SAVE DATABASE
    // ONLY SELECTED SCHOOLS
    // ========================================

    const saved = await FinalSubmission.create({

      selectionId,

      // CANDIDATE DETAILS
      candidateId: candidate?._id,
      name: candidate?.name,
      fatherName: candidate?.fatherName,
      dob: candidate?.dob,
      gender: candidate?.gender,
      maritalStatus: candidate?.maritalStatus,
      homeDistrict: candidate?.homeDistrict,
      category: candidate?.category,
      email: candidate?.email,
      mobile: candidate?.mobile,
      ifOther: candidate?.ifOther,

      // SELECTION DETAILS
      post: selectionData?.post,
      area: selectionData?.area,
      subject: selectionData?.subject,
      rollNo: selectionData?.rollNo,
      meritNo: selectionData?.meritNo,
      selCategory: selectionData?.selCategory,
      splCategory: selectionData?.splCategory,

      // ONLY SELECTED SCHOOL NAMES
      choices: selectedSchoolNames,

      // PDF URL
      pdfUrl: upload.secure_url,

      status: "submitted"
    });

    // ========================================
    // UPDATE SELECTION STATUS
    // ========================================

    await Selection.findByIdAndUpdate(
      selectionId,
      {
        $set: {
          status: "Submitted"
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    // ========================================
    // FINAL RESPONSE
    // ========================================

    return res.json({
      success: true,
      message: "Form submitted successfully",
      pdfUrl: upload.secure_url,
      data: saved
    });

  } catch (err) {

    console.error("FINAL SUBMIT ERROR:", err);

    return res.status(500).json({
      success: false,
      message: err.message || "Error in final submit"
    });
  }
};

