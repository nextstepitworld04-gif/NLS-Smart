import {useApp} from '../../app/AppProviders'

export function useCandidateProfile(){
 const {cands,profileId,openProfile,centers,funders,batches,loading,error}=useApp()
 const candidate=cands.find(x=>x.id===profileId)||null
 return {data:candidate,loading,error,close:()=>openProfile(null),centers,funders,batches}
}
