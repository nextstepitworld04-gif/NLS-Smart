// Template text. Must be reviewed by the organisation's legal adviser before launch.
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {getCookiesContent} from '../../content/legal/cookiesContent'
import {LegalDocPage} from './LegalDocPage'

export default function CookiesPage(){
 {/* Template text. Must be reviewed by the organisation's legal adviser before launch. */}
 return <LegalDocPage doc={getCookiesContent(ORGANIZATION,BRAND)}/>
}
