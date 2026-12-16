import {Component} from 'react'
import {Button} from './Button'
import {Card} from './Card'

export class ErrorBoundary extends Component{
 constructor(props){
  super(props)
  this.state={hasError:false}
 }

 static getDerivedStateFromError(){
  return {hasError:true}
 }

 componentDidCatch(){
  // Intentionally avoid displaying or logging stack traces or sensitive state
 }

 render(){
  if(this.state.hasError){
   return <div className="auth-page" data-role="admin">
    <main className="auth-main">
     <Card className="auth-card">
      <h1>Something went wrong</h1>
      <p className="auth-sub">Something went wrong. Please refresh and try again.</p>
      <Button variant="primary" size="md" onClick={()=>window.location.reload()}>Refresh</Button>
     </Card>
    </main>
   </div>
  }
  return this.props.children
 }
}
