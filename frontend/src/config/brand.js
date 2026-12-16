import logoAsset from '../assets/logo/nls-smart-logo.png'

/**
 * Brand identity, asset paths, theme palette, and programme definitions.
 */
export const BRAND={
 name:'NLS Smart',
 fullName:'Navjeevan Smart',
 tagline:'Learn · Skill · Empower',
 shortDescription:'Skilling and Education Programme Management Information System for authorised field and center teams.',
 logoPaths:{
  publicLogo:'/nls-smart-logo.png',
  assetLogo:logoAsset
 },
 themeColor:'#283A27',
 accentColor:'#687B43',
 highlightColor:'#D2A64A',
 pageBackground:'#F7F6F0',
 roleColors:{
  admin:{label:'Admin',accent:'#687B43',deep:'#283A27'},
  head:{label:'Center Head',accent:'#4D7048',deep:'#2F4A33'},
  trainer:{label:'Trainer',accent:'#A9791F',deep:'#6B4A12'},
  placement:{label:'Placement Officer',accent:'#9A5B2E',deep:'#5E3418'}
 },
 programmes:[
  {
   key:'skill',
   name:'Skill Development',
   path:'/signin?programme=skill',
   description:'Mobilization, enrollment, training batches, assessments, and placement follow-ups.'
  },
  {
   key:'education',
   name:'Education',
   path:'/signin?programme=education',
   description:'Student profiles, family background, pre/post assessments, and guardian consent tracking.'
  }
 ]
}
