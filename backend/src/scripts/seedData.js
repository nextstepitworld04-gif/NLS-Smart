import { applyBatchCalculations, applyEnrollmentCalculations, applyPlacementCalculations, applyTrainingCalculations } from '../utils/calculations.js'

const pad = n => String(n).padStart(2, '0')

export function buildSeedData() {
  const names = [
    'Ravi Patil', 'Sneha Jadhav', 'Amit Shaikh', 'Pooja More', 'Kiran Gaikwad',
    'Neha Singh', 'Vikas Pawar', 'Anita Desai', 'Rohan Kale', 'Priya Nair',
    'Sanjay Gupta', 'Meena Kumari', 'Arjun Reddy', 'Divya Sharma', 'Imran Khan',
    'Kavita Joshi', 'Nitin Deshmukh', 'Swati Patel'
  ]
  const comps = [
    'Reliance Retail', 'Tally Solutions', 'DMart',
    'Infosys BPM', 'Tata Croma', 'HDFC Support'
  ]

  const centers = [
    {
      id: 'c1', name: 'Pune Center', code: 'PUN', address: '12 MG Road, Camp',
      city: 'Pune', district: 'Pune', state: 'Maharashtra', pincode: '411001',
      phone: '9820010001', email: 'pune@nlssmart.org', center_head_id: 'u_head',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'c2', name: 'Nashik Center', code: 'NSK', address: '45 College Road',
      city: 'Nashik', district: 'Nashik', state: 'Maharashtra', pincode: '422005',
      phone: '9820010002', email: 'nashik@nlssmart.org', center_head_id: 'u_head2',
      status: 'Active', created_at: '2026-04-05T09:00:00Z'
    }
  ]

  const courses = [
    {
      id: 'r1', name: 'Retail Sales', code: 'RS101', duration: 240,
      description: 'Store operations, billing, and customer service skills.',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'r2', name: 'Data Entry', code: 'DE102', duration: 200,
      description: 'Computer fundamentals, typing speed, and office spreadsheets.',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'r3', name: 'Customer Care', code: 'CC103', duration: 180,
      description: 'Voice communication, CRM handling, and issue resolution.',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    }
  ]

  const funders = [
    {
      id: 'f1', name: 'CSR Foundation', contact_person: 'Anand Kulkarni',
      phone: '9820020001', email: 'grants@csrfoundation.org',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'f2', name: 'State Skill Mission', contact_person: 'Rekha Deshmukh',
      phone: '9820020002', email: 'mission@stateskill.gov.in',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    }
  ]

  const users = [
    {
      id: 'u_admin', full_name: 'Admin User', email: 'admin@nlssmart.org',
      phone: '9820000001', role: 'admin', center_id: null,
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'u_head', full_name: 'Meera Joshi', email: 'meera.joshi@nlssmart.org',
      phone: '9820000002', role: 'head', center_id: 'c1',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 'u_head2', full_name: 'Prakash Sawant', email: 'prakash.sawant@nlssmart.org',
      phone: '9820000005', role: 'head', center_id: 'c2',
      status: 'Active', created_at: '2026-04-05T09:00:00Z'
    },
    {
      id: 't1', full_name: 'Suresh Kulkarni', email: 'suresh.kulkarni@nlssmart.org',
      phone: '9820000003', role: 'trainer', center_id: 'c1',
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    },
    {
      id: 't2', full_name: 'Anjali Rane', email: 'anjali.rane@nlssmart.org',
      phone: '9820000004', role: 'trainer', center_id: 'c2',
      status: 'Active', created_at: '2026-04-05T09:00:00Z'
    },
    {
      id: 'u_placement', full_name: 'Rahul Verma', email: 'rahul.verma@nlssmart.org',
      phone: '9820000006', role: 'placement', center_id: null,
      status: 'Active', created_at: '2026-04-01T09:00:00Z'
    }
  ]

  const batches = [
    applyBatchCalculations({
      id: 'b1', batch_no: 'B1', course_id: 'r1', center_id: 'c1',
      trainer_id: 't1', start_date: '2026-08-20', end_date: '2026-10-20', status: 'Completed'
    }),
    applyBatchCalculations({
      id: 'b2', batch_no: 'B2', course_id: 'r2', center_id: 'c2',
      trainer_id: 't2', start_date: '2026-08-25', end_date: '2026-10-25', status: 'Running'
    }),
    applyBatchCalculations({
      id: 'b3', batch_no: 'B3', course_id: 'r2', center_id: 'c1',
      trainer_id: 't1', start_date: '2026-09-10', end_date: '2026-11-10', status: 'Running'
    })
  ]

  const candidates = []
  const enrollments = []
  const trainings = []
  const placements = []

  names.forEach((name, n) => {
    const i = n + 1
    const c2 = i % 3 === 0
    const center = c2 ? 'c2' : 'c1'
    const stg = i % 6
    const k = 'k' + i
    const ph = '98200' + (10100 + i * 37)
    const course = c2
      ? ['Data Entry', 'Customer Care'][i % 2]
      : ['Retail Sales', 'Data Entry', 'Customer Care'][i % 3]

    candidates.push({
      id: k,
      created_at: `2026-${pad(5 + Math.ceil(i / 3))}-${pad(1 + i)}T10:00:00Z`,
      center_id: center,
      mobilization_date: `2026-${pad(5 + Math.ceil(i / 3))}-${pad(1 + i)}`,
      name,
      phone: ph,
      whatsapp: ph,
      category: ['General', 'OBC', 'SC', 'ST'][i % 4],
      qualification: ['12th Pass', 'Graduate', '10th Pass'][i % 3],
      location: ['Ambarnath', 'Ulhasnagar', 'Badlapur', 'Kalyan'][i % 4],
      remarks: '',
      interest_type: 'Training',
      course_interest: course,
      source: ['Camp', 'Referral', 'Social Media', 'Walk-in'][i % 4],
      referred_by: '',
      interested_join: stg === 0 ? 'No' : 'Yes',
      remark2: ''
    })

    if (stg >= 2) {
      enrollments.push(
        applyEnrollmentCalculations({
          id: 'e' + i,
          candidate_id: k,
          enrollment_no: 'NJS-2026-' + String(i).padStart(5, '0'),
          funder_id: i % 2 ? 'f1' : 'f2',
          gender: i % 2 ? 'Male' : 'Female',
          address: 'Near station, ' + ['Ambarnath', 'Ulhasnagar', 'Badlapur', 'Kalyan'][i % 4] + ', Maharashtra',
          location: 'Maharashtra',
          phone: ph,
          whatsapp: ph,
          email: name.split(' ')[0].toLowerCase() + '@mail.com',
          aadhar: '4321' + String(10000000 + i * 7919).slice(0, 8),
          pan: 'ABCDE' + (1000 + i) + 'F',
          qualification: '12th Pass',
          specialization: 'General',
          dob: `${1996 + (i % 9)}-0${1 + (i % 9)}-1${i % 9}`,
          annual_income: 90000 + i * 8000,
          guardian_occupation: ['Farmer', 'Driver', 'Shopkeeper', 'Labourer'][i % 4]
        }, i - 1)
      )
    }

    if (stg >= 3) {
      const done = stg >= 4
      const m = (a, b) => Math.min(150, a + (i * b) % 70)
      trainings.push(
        applyTrainingCalculations({
          id: 't' + i,
          candidate_id: k,
          batch_id: c2 ? 'b2' : (i % 2 ? 'b1' : 'b3'),
          status: done ? 'Completed' : (i % 7 === 0 ? 'Dropped' : 'Ongoing'),
          drop_reason: i % 7 === 0 && !done ? 'Relocated' : null,
          pre_marks: m(60, 7),
          mid_marks: done ? m(70, 11) : null,
          post_marks: done ? m(75, 13) : null,
          certificate: done ? 'Yes' : 'No'
        })
      )
    }

    if (stg === 5) {
      placements.push(
        applyPlacementCalculations({
          id: 'p' + i,
          candidate_id: k,
          status: 'Placed',
          company: comps[i % 6],
          designation: ['Sales Associate', 'Data Operator', 'Support Executive'][i % 3],
          joining_date: `2026-${pad(8 + (i % 3))}-15`,
          salary: 12000 + (i % 5) * 1500,
          fu1_date: '2026-10-20',
          fu1_remarks: 'Working well',
          ...(i > 10 ? { fu2_date: '2026-11-20', fu2_remarks: 'Good feedback' } : {}),
          evidence_proof: 'Offer Letter'
        })
      )
    }
  })

  const now = new Date()
  const curYm = now.toISOString().slice(0, 7)
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 10).toISOString().slice(0, 7)
  const prev2 = new Date(now.getFullYear(), now.getMonth() - 2, 10).toISOString().slice(0, 7)

  const baseEdu = {
    religion_other: '',
    disability_category: 'None',
    disability_certificate_available: 'No',
    mother_occupation_other: '',
    father_occupation_other: '',
    alternate_contact_no: '',
    deleted_at: null,
    deleted_by: null
  }

  const education_students = [
    {
      id: 'edu1', sr_no: 1, center_id: 'c1', school_no: 'SCH-PUN-01', gr_no: 'GR-2026-101', application_date: `${curYm}-01`,
      class_selected: 'Class 8', student_name: 'Aarav Shinde', gender: 'Male', date_of_birth: '2013-05-14',
      birth_certificate_available: 'Yes', place_of_birth: 'Pune', caste_category: 'OBC', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '542188901234', present_address: 'Lane 4, Shivajinagar, Pune',
      permanent_address: 'Lane 4, Shivajinagar, Pune', state: 'Maharashtra', district: 'Pune', pincode: '411005',
      contact_no: '9823011001', alternate_contact_no: '9823011099',
      mother_name: 'Sunita Shinde', mother_occupation: 'Tailor', father_name: 'Ramesh Shinde', father_occupation: 'Driver',
      number_of_siblings: 2, siblings_going_to_school: 'Yes', family_monthly_income: 14500,
      pre_total_marks: 100, pre_obtained_marks: 52, pre_reading: 2, pre_writing: 2, pre_speaking: 3, pre_confidence: 2, pre_understanding: 3, pre_critical_thinking: 2,
      pre_teacher_remarks: 'Reads slowly but participates well in oral Q&A.',
      post_total_marks: 100, post_obtained_marks: 81, post_reading: 4, post_writing: 4, post_speaking: 4, post_confidence: 4, post_understanding: 4, post_critical_thinking: 4,
      post_teacher_remarks: 'Strong improvement in reading fluency and sentence structure.',
      overall_performance_remarks: 'Consistent attendance and steady academic growth across the term.',
      created_by: 'Meera Joshi', created_at: `${curYm}-01T10:00:00Z`, updated_at: `${curYm}-01T10:00:00Z`
    },
    {
      id: 'edu2', sr_no: 2, center_id: 'c1', school_no: 'SCH-PUN-01', gr_no: 'GR-2026-102', application_date: `${prev}-18`,
      class_selected: 'Class 7', student_name: 'Ananya Kamble', gender: 'Female', date_of_birth: '2014-08-22',
      birth_certificate_available: 'Yes', place_of_birth: 'Pune', caste_category: 'SC', religion: 'Buddhist',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '678912345678', present_address: 'Bibwewadi, Pune',
      permanent_address: 'Bibwewadi, Pune', state: 'Maharashtra', district: 'Pune', pincode: '411037',
      contact_no: '9823011002', mother_name: 'Kavita Kamble', mother_occupation: 'Domestic Helper',
      father_name: 'Vilas Kamble', father_occupation: 'Factory Worker',
      number_of_siblings: 1, siblings_going_to_school: 'Yes', family_monthly_income: 12000,
      pre_total_marks: 100, pre_obtained_marks: 61, pre_reading: 3, pre_writing: 3, pre_speaking: 2, pre_confidence: 2, pre_understanding: 3, pre_critical_thinking: 3,
      pre_teacher_remarks: 'Understands math concepts quickly; hesitant to speak in class.',
      post_total_marks: 100, post_obtained_marks: 88, post_reading: 5, post_writing: 4, post_speaking: 4, post_confidence: 5, post_understanding: 5, post_critical_thinking: 4,
      post_teacher_remarks: 'Now leads group reading sessions confidently.',
      overall_performance_remarks: 'Top performer in Class 7 assessments this cycle.',
      created_by: 'Meera Joshi', created_at: `${prev}-18T11:30:00Z`, updated_at: `${curYm}-01T09:15:00Z`
    },
    {
      id: 'edu3', sr_no: 3, center_id: 'c1', school_no: 'SCH-PUN-02', gr_no: 'GR-2026-103', application_date: `${prev}-24`,
      class_selected: 'Class 6', student_name: 'Zoya Shaikh', gender: 'Female', date_of_birth: '2015-02-11',
      birth_certificate_available: 'Yes', place_of_birth: 'Pune', caste_category: 'General', religion: 'Islam',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '781234569012', present_address: 'Kondhwa Khurd, Pune',
      permanent_address: 'Kondhwa Khurd, Pune', state: 'Maharashtra', district: 'Pune', pincode: '411048',
      contact_no: '9823011003', mother_name: 'Nazma Shaikh', mother_occupation: 'Homemaker',
      father_name: 'Imtiyaz Shaikh', father_occupation: 'Electrician',
      number_of_siblings: 3, siblings_going_to_school: 'Yes', family_monthly_income: 16000,
      pre_total_marks: 100, pre_obtained_marks: 44, pre_reading: 2, pre_writing: 2, pre_speaking: 2, pre_confidence: 2, pre_understanding: 2, pre_critical_thinking: 2,
      pre_teacher_remarks: 'Needs extra writing practice and vocabulary support.',
      post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Meera Joshi', created_at: `${prev}-24T09:45:00Z`, updated_at: `${prev}-24T09:45:00Z`
    },
    {
      id: 'edu4', sr_no: 4, center_id: 'c1', school_no: 'SCH-PUN-02', gr_no: 'GR-2026-104', application_date: `${prev2}-14`,
      class_selected: 'Class 9', student_name: 'Rohan Jadhav', gender: 'Male', date_of_birth: '2012-11-03',
      birth_certificate_available: 'Yes', place_of_birth: 'Baramati', caste_category: 'OBC', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '891234567890', present_address: 'Katraj, Pune',
      permanent_address: 'Baramati, Pune', state: 'Maharashtra', district: 'Pune', pincode: '411046',
      contact_no: '9823011004', mother_name: 'Lata Jadhav', mother_occupation: 'Farmer',
      father_name: 'Santosh Jadhav', father_occupation: 'Farmer',
      number_of_siblings: 2, siblings_going_to_school: 'Yes', family_monthly_income: 11000,
      pre_total_marks: 100, pre_obtained_marks: 49, pre_reading: 3, pre_writing: 2, pre_speaking: 3, pre_confidence: 3, pre_understanding: 2, pre_critical_thinking: 2,
      pre_teacher_remarks: 'Good comprehension when examples are local.',
      post_total_marks: 100, post_obtained_marks: 73, post_reading: 4, post_writing: 3, post_speaking: 4, post_confidence: 4, post_understanding: 4, post_critical_thinking: 4,
      post_teacher_remarks: 'Marked gain in written answers and critical thinking.',
      overall_performance_remarks: 'Ready for Class 10 bridge module.',
      created_by: 'Meera Joshi', created_at: `${prev2}-14T14:20:00Z`, updated_at: `${prev}-28T16:10:00Z`
    },
    {
      id: 'edu5', sr_no: 5, center_id: 'c1', school_no: 'SCH-PUN-01', gr_no: 'GR-2026-105', application_date: `${curYm}-01`,
      class_selected: 'Class 5', student_name: 'Tanvi Pawar', gender: 'Female', date_of_birth: '2016-01-19',
      birth_certificate_available: 'Yes', place_of_birth: 'Pune', caste_category: 'ST', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '901234561122', present_address: 'Hadapsar, Pune',
      permanent_address: 'Hadapsar, Pune', state: 'Maharashtra', district: 'Pune', pincode: '411028',
      contact_no: '9823011005', mother_name: 'Manisha Pawar', mother_occupation: 'Vendor',
      father_name: 'Dipak Pawar', father_occupation: 'Daily Wage',
      number_of_siblings: 1, siblings_going_to_school: 'Yes', family_monthly_income: 9500,
      pre_total_marks: 100, pre_obtained_marks: 56, pre_reading: 3, pre_writing: 2, pre_speaking: 3, pre_confidence: 3, pre_understanding: 3, pre_critical_thinking: 2,
      pre_teacher_remarks: 'Curious learner; asks thoughtful questions.',
      post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Meera Joshi', created_at: `${curYm}-01T11:00:00Z`, updated_at: `${curYm}-01T11:00:00Z`
    },
    {
      id: 'edu6', sr_no: 6, center_id: 'c1', school_no: 'SCH-PUN-03', gr_no: 'GR-2026-106', application_date: `${curYm}-01`,
      class_selected: 'Class 7', student_name: 'Sahil Waghmare', gender: 'Male', date_of_birth: '2014-04-07',
      birth_certificate_available: 'No', place_of_birth: 'Pune', caste_category: 'SC', religion: 'Hindu',
      aadhaar_id_type: 'Not available', aadhaar_number: '', present_address: 'Yerawada, Pune',
      permanent_address: '', state: 'Maharashtra', district: 'Pune', pincode: '411006',
      contact_no: '9823011006', mother_name: '', mother_occupation: '', father_name: '', father_occupation: '',
      number_of_siblings: null, siblings_going_to_school: 'No', family_monthly_income: null,
      pre_total_marks: null, pre_obtained_marks: null, pre_reading: null, pre_writing: null, pre_speaking: null, pre_confidence: null, pre_understanding: null, pre_critical_thinking: null,
      pre_teacher_remarks: '', post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Meera Joshi', created_at: `${curYm}-01T12:15:00Z`, updated_at: `${curYm}-01T12:15:00Z`
    },
    {
      id: 'edu7', sr_no: 1, center_id: 'c2', school_no: 'SCH-NSK-01', gr_no: 'GR-2026-201', application_date: `${prev2}-19`,
      class_selected: 'Class 8', student_name: 'Pratiksha Sonawane', gender: 'Female', date_of_birth: '2013-09-29',
      birth_certificate_available: 'Yes', place_of_birth: 'Nashik', caste_category: 'OBC', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '445566778899', present_address: 'Panchavati, Nashik',
      permanent_address: 'Panchavati, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422003',
      contact_no: '9823022001', mother_name: 'Vandana Sonawane', mother_occupation: 'Anganwadi Helper',
      father_name: 'Kishor Sonawane', father_occupation: 'Carpenter',
      number_of_siblings: 1, siblings_going_to_school: 'Yes', family_monthly_income: 15000,
      pre_total_marks: 100, pre_obtained_marks: 58, pre_reading: 3, pre_writing: 3, pre_speaking: 2, pre_confidence: 3, pre_understanding: 3, pre_critical_thinking: 3,
      pre_teacher_remarks: 'Strong written work; working on spoken English confidence.',
      post_total_marks: 100, post_obtained_marks: 84, post_reading: 4, post_writing: 5, post_speaking: 4, post_confidence: 4, post_understanding: 5, post_critical_thinking: 4,
      post_teacher_remarks: 'Delivered morning assembly summary clearly.',
      overall_performance_remarks: 'Excellent overall progress across comprehension and expression.',
      created_by: 'Prakash Sawant', created_at: `${prev2}-19T10:30:00Z`, updated_at: `${prev}-29T15:00:00Z`
    },
    {
      id: 'edu8', sr_no: 2, center_id: 'c2', school_no: 'SCH-NSK-01', gr_no: 'GR-2026-202', application_date: `${prev}-09`,
      class_selected: 'Class 6', student_name: 'Omkar More', gender: 'Male', date_of_birth: '2015-07-16',
      birth_certificate_available: 'Yes', place_of_birth: 'Nashik', caste_category: 'General', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '334455667788', present_address: 'Satpur Colony, Nashik',
      permanent_address: 'Satpur Colony, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422007',
      contact_no: '9823022002', mother_name: 'Meena More', mother_occupation: 'Homemaker',
      father_name: 'Nitin More', father_occupation: 'Mechanic',
      number_of_siblings: 2, siblings_going_to_school: 'Yes', family_monthly_income: 13500,
      pre_total_marks: 100, pre_obtained_marks: 38, pre_reading: 1, pre_writing: 2, pre_speaking: 2, pre_confidence: 2, pre_understanding: 2, pre_critical_thinking: 1,
      pre_teacher_remarks: 'Started with foundational reading gaps.',
      post_total_marks: 100, post_obtained_marks: 66, post_reading: 3, post_writing: 3, post_speaking: 3, post_confidence: 3, post_understanding: 4, post_critical_thinking: 3,
      post_teacher_remarks: 'Now reads short stories independently.',
      overall_performance_remarks: '28-point jump highlights effectiveness of remedial phonics sessions.',
      created_by: 'Prakash Sawant', created_at: `${prev}-09T09:15:00Z`, updated_at: `${curYm}-01T08:40:00Z`
    },
    {
      id: 'edu9', sr_no: 3, center_id: 'c2', school_no: 'SCH-NSK-02', gr_no: 'GR-2026-203', application_date: `${prev}-21`,
      class_selected: 'Class 10', student_name: 'Nandini Ahirrao', gender: 'Female', date_of_birth: '2011-12-05',
      birth_certificate_available: 'Yes', place_of_birth: 'Igatpuri', caste_category: 'ST', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '223344556677', present_address: 'Cidco, Nashik',
      permanent_address: 'Igatpuri, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422009',
      contact_no: '9823022003', mother_name: 'Rekha Ahirrao', mother_occupation: 'Craft Artisan',
      father_name: 'Ganesh Ahirrao', father_occupation: 'Security Guard',
      number_of_siblings: 2, siblings_going_to_school: 'Yes', family_monthly_income: 14000,
      pre_total_marks: 100, pre_obtained_marks: 67, pre_reading: 3, pre_writing: 3, pre_speaking: 3, pre_confidence: 3, pre_understanding: 4, pre_critical_thinking: 3,
      pre_teacher_remarks: 'Dedicated student preparing for board exams.',
      post_total_marks: 100, post_obtained_marks: 91, post_reading: 5, post_writing: 5, post_speaking: 4, post_confidence: 5, post_understanding: 5, post_critical_thinking: 5,
      post_teacher_remarks: 'Outstanding analytical writing and reasoning.',
      overall_performance_remarks: 'Model student; mentors younger learners twice a week.',
      created_by: 'Prakash Sawant', created_at: `${prev}-21T11:10:00Z`, updated_at: `${curYm}-01T09:30:00Z`
    },
    {
      id: 'edu10', sr_no: 4, center_id: 'c2', school_no: 'SCH-NSK-02', gr_no: 'GR-2026-204', application_date: `${curYm}-01`,
      class_selected: 'Class 7', student_name: 'Faizan Ansari', gender: 'Male', date_of_birth: '2014-03-27',
      birth_certificate_available: 'Yes', place_of_birth: 'Malegaon', caste_category: 'OBC', religion: 'Islam',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '112233445566', present_address: 'Dwarka, Nashik',
      permanent_address: 'Malegaon, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422011',
      contact_no: '9823022004', mother_name: 'Shabana Ansari', mother_occupation: 'Weaver',
      father_name: 'Salim Ansari', father_occupation: 'Shop Assistant',
      number_of_siblings: 3, siblings_going_to_school: 'Yes', family_monthly_income: 15500,
      pre_total_marks: 100, pre_obtained_marks: 51, pre_reading: 2, pre_writing: 3, pre_speaking: 2, pre_confidence: 2, pre_understanding: 3, pre_critical_thinking: 2,
      pre_teacher_remarks: 'Attentive in science experiments.',
      post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Prakash Sawant', created_at: `${curYm}-01T10:05:00Z`, updated_at: `${curYm}-01T10:05:00Z`
    },
    {
      id: 'edu11', sr_no: 5, center_id: 'c2', school_no: 'SCH-NSK-01', gr_no: 'GR-2026-205', application_date: `${prev}-27`,
      class_selected: 'Class 5', student_name: 'Komal Deshmukh', gender: 'Female', date_of_birth: '2016-06-12',
      birth_certificate_available: 'Yes', place_of_birth: 'Nashik', caste_category: 'General', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '998877665544', present_address: 'Gangapur Road, Nashik',
      permanent_address: 'Gangapur Road, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422013',
      contact_no: '9823022005', mother_name: 'Pallavi Deshmukh', mother_occupation: 'Nurse Aide',
      father_name: 'Sanjay Deshmukh', father_occupation: 'Delivery Executive',
      number_of_siblings: 1, siblings_going_to_school: 'Yes', family_monthly_income: 17000,
      pre_total_marks: 100, pre_obtained_marks: 59, pre_reading: 3, pre_writing: 3, pre_speaking: 3, pre_confidence: 2, pre_understanding: 3, pre_critical_thinking: 3,
      pre_teacher_remarks: 'Cheerful and punctual; improving handwriting speed.',
      post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Prakash Sawant', created_at: `${prev}-27T13:20:00Z`, updated_at: `${prev}-27T13:20:00Z`
    },
    {
      id: 'edu12', sr_no: 6, center_id: 'c2', school_no: 'SCH-NSK-03', gr_no: 'GR-2026-206', application_date: `${prev}-30`,
      class_selected: 'Class 8', student_name: 'Tejas Bhosale', gender: 'Male', date_of_birth: '2013-10-08',
      birth_certificate_available: 'Yes', place_of_birth: 'Nashik', caste_category: 'OBC', religion: 'Hindu',
      aadhaar_id_type: 'Aadhaar', aadhaar_number: '665544332211', present_address: '',
      permanent_address: 'Adgaon, Nashik', state: 'Maharashtra', district: 'Nashik', pincode: '422003',
      contact_no: '9823022006', mother_name: '', mother_occupation: '', father_name: 'Dnyaneshwar Bhosale', father_occupation: 'Auto Driver',
      number_of_siblings: null, siblings_going_to_school: 'Yes', family_monthly_income: null,
      pre_total_marks: null, pre_obtained_marks: null, pre_reading: null, pre_writing: null, pre_speaking: null, pre_confidence: null, pre_understanding: null, pre_critical_thinking: null,
      pre_teacher_remarks: '', post_total_marks: null, post_obtained_marks: null, post_reading: null, post_writing: null, post_speaking: null, post_confidence: null, post_understanding: null, post_critical_thinking: null,
      post_teacher_remarks: '', overall_performance_remarks: '',
      created_by: 'Prakash Sawant', created_at: `${prev}-30T15:40:00Z`, updated_at: `${prev}-30T15:40:00Z`
    }
  ].map(r => ({ ...baseEdu, ...r }))

  const activity_logs = [
    {
      id: 'act1',
      timestamp: '2026-11-28T10:15:00Z',
      user_id: 'u_admin',
      user_name: 'Admin User',
      user_role: 'admin',
      module: null,
      action: 'create',
      record_type: 'batch',
      record_id: 'b3',
      record_name: 'Batch B3',
      details: 'Created batch B3 for Pune Center'
    }
  ]

  return {
    centers,
    courses,
    funders,
    users,
    batches,
    candidates,
    enrollments,
    trainings,
    placements,
    education_students,
    activity_logs
  }
}

export async function seedDatabase(supabase, { preserveExistingAdmins = true } = {}) {
  const data = buildSeedData()

  // Clear child-to-parent tables if doing a clean reset
  const deleteOrder = [
    'activity_logs',
    'education_student_photos',
    'education_students',
    'placements',
    'trainings',
    'enrollments',
    'candidates',
    'batches',
    'funders',
    'courses'
  ]

  let preservedAdmins = []
  if (preserveExistingAdmins) {
    const { data: existingUsers } = await supabase
      .from('users')
      .select('*')
      .not('auth_user_id', 'is', null)
    preservedAdmins = existingUsers || []
  }

  for (const tbl of deleteOrder) {
    const { error } = await supabase.from(tbl).delete().neq('id', '__never__')
    if (error && !tbl.endsWith('_photos')) throw error
  }
  await supabase.from('education_student_photos').delete().neq('student_id', '__never__')
  await supabase.from('users').delete().neq('id', '__never__')
  await supabase.from('centers').delete().neq('id', '__never__')

  const insertOrder = [
    'centers',
    'courses',
    'funders',
    'users',
    'batches',
    'candidates',
    'enrollments',
    'trainings',
    'placements',
    'education_students',
    'activity_logs'
  ]

  for (const tbl of insertOrder) {
    if (!data[tbl].length) continue
    const { error } = await supabase.from(tbl).insert(data[tbl])
    if (error) throw error
  }

  // Re-attach any Google-linked users that were not part of the static seed emails
  for (const u of preservedAdmins) {
    const match = data.users.find(s => s.email?.toLowerCase() === u.email?.toLowerCase())
    if (match) {
      await supabase.from('users').update({ auth_user_id: u.auth_user_id }).eq('id', match.id)
    } else {
      await supabase.from('users').insert(u)
    }
  }

  return {
    counts: Object.fromEntries(insertOrder.map(k => [k, data[k].length]))
  }
}
