// Template text. Must be reviewed by the organisation's legal adviser before launch.
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {getDataProtectionContent} from '../../content/legal/dataProtectionContent'
import {LegalDocPage} from './LegalDocPage'

export default function DataProtectionPage(){
 {/* Template text. Must be reviewed by the organisation's legal adviser before launch. */}
 return <LegalDocPage doc={getDataProtectionContent(ORGANIZATION,BRAND)}/>
}
