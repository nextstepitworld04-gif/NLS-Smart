export const ROLE_LABEL={
 admin:'Admin',
 head:'Center Head',
 trainer:'Trainer',
 placement:'Placement Officer'
}

export const ROLE_INFO={
 admin:['admin','Full control of every center, course, funder and workflow, plus the placement rate across the programme.'],
 head:['head','Runs one center: mobilizes and enrolls candidates, creates batches and assigns students.'],
 trainer:['trainer','Sees only their own batches and enters Pre, Mid and Post assessment marks.'],
 placement:['placement','Records placements and three follow-ups. Personal IDs stay hidden from this role.']
}

export const EDUCATION_ROLES=['admin','head']

export const EDUCATION_NAV={
 admin:[
  ['/education','Dashboard','dashboard'],
  ['/education/students','Students','mobilization']
 ],
 head:[
  ['/education','Dashboard','dashboard'],
  ['/education/students','Students','mobilization'],
  ['/education/students/new','Add Student','plus']
 ]
}

export const NAV={
 admin:[
  ['/app','Dashboard','dashboard'],
  ['/app/mobilization','Mobilization','mobilization'],
  ['/app/enrollment','Enrollment','enrollment'],
  ['/app/training','Training','training'],
  ['/app/placement','Placement','placement'],
  ['/app/setup','Setup','setup']
 ],
 head:[
  ['/app','Dashboard','dashboard'],
  ['/app/mobilization','Mobilization','mobilization'],
  ['/app/enrollment','Enrollment','enrollment'],
  ['/app/training','Training','training']
 ],
 trainer:[
  ['/app','Dashboard','dashboard'],
  ['/app/training','My Batches','training']
 ],
 placement:[
  ['/app','Dashboard','dashboard'],
  ['/app/placement','Placement','placement']
 ]
}

// UI checks only. The backend must enforce the same rules.
export const PERMISSIONS={
 admin:{
  scope:'all',
  canManageBatches:true,
  canEditMarks:true,
  canTransferBatch:true,
  canSeeAllCenters:true,
  canManageSetup:true,
  canViewDashboardFilters:true,
  hideSensitiveIds:false,
  canExport:true,
  actions:{
   candidate:{create:true,edit:true,delete:true},
   enrollment:{create:true,edit:true,delete:true},
   training:{create:true,edit:true,delete:true},
   batch:{create:true,edit:true,delete:true},
   placement:{create:true,edit:true,delete:true},
   center:{create:true,edit:true,delete:true},
   course:{create:true,edit:true,delete:true},
   funder:{create:true,edit:true,delete:true},
   user:{create:true,edit:true,delete:true}
  },
  education:{
   scope:'all',
   canView:true,
   canFilter:true,
   canExport:true,
   canCreate:false,
   canEdit:false,
   canDelete:false
  }
 },
 head:{
  scope:'center',
  canManageBatches:true,
  canEditMarks:false,
  canTransferBatch:true,
  canSeeAllCenters:false,
  canManageSetup:false,
  canViewDashboardFilters:false,
  hideSensitiveIds:false,
  canExport:true,
  actions:{
   candidate:{create:true,edit:true,delete:true},
   enrollment:{create:true,edit:true,delete:true},
   training:{create:true,edit:true,delete:true},
   batch:{create:true,edit:true,delete:true},
   placement:{create:false,edit:false,delete:false},
   center:{create:false,edit:false,delete:false},
   course:{create:false,edit:false,delete:false},
   funder:{create:false,edit:false,delete:false},
   user:{create:false,edit:false,delete:false}
  },
  education:{
   scope:'center',
   canView:true,
   canFilter:true,
   canExport:true,
   canCreate:true,
   canEdit:true,
   canDelete:true
  }
 },
 trainer:{
  scope:'batches',
  canManageBatches:false,
  canEditMarks:true,
  canTransferBatch:false,
  canSeeAllCenters:false,
  canManageSetup:false,
  canViewDashboardFilters:false,
  hideSensitiveIds:true,
  canExport:true,
  actions:{
   candidate:{create:false,edit:false,delete:false},
   enrollment:{create:false,edit:false,delete:false},
   training:{create:false,edit:true,delete:false},
   batch:{create:false,edit:false,delete:false},
   placement:{create:false,edit:false,delete:false},
   center:{create:false,edit:false,delete:false},
   course:{create:false,edit:false,delete:false},
   funder:{create:false,edit:false,delete:false},
   user:{create:false,edit:false,delete:false}
  },
  education:{
   scope:'none',
   canView:false,
   canFilter:false,
   canExport:false,
   canCreate:false,
   canEdit:false,
   canDelete:false
  }
 },
 placement:{
  scope:'completed',
  canManageBatches:false,
  canEditMarks:false,
  canTransferBatch:false,
  canSeeAllCenters:true,
  canManageSetup:false,
  canViewDashboardFilters:false,
  hideSensitiveIds:true,
  canExport:true,
  actions:{
   candidate:{create:false,edit:false,delete:false},
   enrollment:{create:false,edit:false,delete:false},
   training:{create:false,edit:false,delete:false},
   batch:{create:false,edit:false,delete:false},
   placement:{create:true,edit:true,delete:false},
   center:{create:false,edit:false,delete:false},
   course:{create:false,edit:false,delete:false},
   funder:{create:false,edit:false,delete:false},
   user:{create:false,edit:false,delete:false}
  },
  education:{
   scope:'none',
   canView:false,
   canFilter:false,
   canExport:false,
   canCreate:false,
   canEdit:false,
   canDelete:false
  }
 }
}

export function canAccessEducation(role){
 return EDUCATION_ROLES.includes(role)
}

export function canEditEducation(role){
 return !!PERMISSIONS[role]?.education?.canCreate
}

export function canAccessRoute(role,path){
 return (NAV[role]||[]).some(([p])=>p===path)
}

export function canAction(role,action,recordType){
 return !!PERMISSIONS[role]?.actions?.[recordType]?.[action]
}

 export function canDelete(role,recordType,record,user){
  if(!canAction(role,'delete',recordType))return false
  if(role==='admin'){
   if(recordType==='user'&&record?.id&&(record.id===user?.id||record.id==='u_admin'))return false
   return true
  }
  if(role==='head'){
   if(!['candidate','enrollment','training','batch'].includes(recordType))return false
   const recCenter=record?.center_id
   if(recCenter&&user?.center_id)return recCenter===user.center_id
   return true
  }
  return false
 }

 export const IMPORT_ROLES={
  mobilization:['admin','head'],
  enrollment:['admin','head'],
  training:['admin','head','trainer'],
  placement:['admin','placement'],
  centers:['admin'],
  courses:['admin'],
  funders:['admin'],
  users:['admin'],
  education:['head']
 }

 export function canImport(role,module){
  return !!IMPORT_ROLES[module]?.includes(role)
 }
