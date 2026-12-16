// Template text. Must be reviewed by the organisation's legal adviser before launch.
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {getPrivacyContent} from '../../content/legal/privacyContent'
import {LegalDocPage} from './LegalDocPage'

export default function PrivacyPage(){
 {/* Template text. Must be reviewed by the organisation's legal adviser before launch. */}
 return <LegalDocPage doc={getPrivacyContent(ORGANIZATION,BRAND)}/>
}
