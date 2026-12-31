import Client from './client'
import { getChatGPTUser, chatGPTSignInPath, chatGPTSignOutPath } from './chatgpt-auth'
export const dynamic = 'force-dynamic'
export default async function Home() {
  const user = await getChatGPTUser()
  const local = process.env.NODE_ENV === 'development' && !user
  return (
    <Client
      mode={user ? 'account' : 'device'}
      source={local ? 'local' : 'hosted'}
      name={user?.fullName || ''}
      login={local ? undefined : chatGPTSignInPath('/?welcome=dashboard')}
      logout={user ? chatGPTSignOutPath('/') : undefined}
    />
  )
}
