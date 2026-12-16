// Template text. Must be reviewed by the organisation's legal adviser before launch.
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {getTermsContent} from '../../content/legal/termsContent'
import {LegalDocPage} from './LegalDocPage'

export default function TermsPage(){
 {/* Template text. Must be reviewed by the organisation's legal adviser before launch. */}
 return <LegalDocPage doc={getTermsContent(ORGANIZATION,BRAND)}/>
}
