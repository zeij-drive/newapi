/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useNavigate } from '@tanstack/react-router'
import {
  UserIcon as User,
  WalletIcon as Wallet,
  SignOutIcon as LogOut,
  GearIcon as Settings,
  ShieldCheckIcon as ShieldCheck,
} from '@phosphor-icons/react'
import { CaretUpDownIcon } from '@/components/glyph-icons'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import useDialogState from '@/hooks/use-dialog'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'
import { useUserDisplay } from '@/hooks/use-user-display'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

const avatarFallbackClassName = 'font-semibold text-white'

type ProfileDropdownProps = {
  /**
   * - 'avatar': compact avatar button (top bars, public pages).
   * - 'sidebar': full-width user card pinned to the sidebar footer.
   */
  variant?: 'avatar' | 'sidebar'
}

export function ProfileDropdown(props: ProfileDropdownProps) {
  const variant = props.variant ?? 'avatar'
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [open, setOpen] = useDialogState()
  const user = useAuthStore((state) => state.auth.user)
  const { displayName, roleLabel } = useUserDisplay(user)
  const isSuperAdmin = user?.role === ROLE.SUPER_ADMIN
  const isWalletVisible = useIsSidebarModuleVisible('/wallet')
  const isSecurityVisible = useIsSidebarModuleVisible('/security')
  const avatarName = user?.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const avatarFallbackStyle = useMemo(
    () => getUserAvatarStyle(avatarName),
    [avatarName]
  )

  return (
    <>
      <DropdownMenu modal={false}>
        {variant === 'sidebar' ? (
          <SidebarUserTrigger
            name={displayName}
            caption={roleLabel}
            fallback={avatarFallback}
            fallbackStyle={avatarFallbackStyle}
          />
        ) : (
          <DropdownMenuTrigger
            render={<Button variant='ghost' className='relative size-6 p-0' />}
          >
            <Avatar className='size-6'>
              <AvatarFallback
                className={`${avatarFallbackClassName} text-[11px]`}
                style={avatarFallbackStyle}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
        )}
        <ProfileMenuContent variant={variant}>
          <div className='flex items-center gap-2 px-1.5 py-1.5'>
            <Avatar className='size-8'>
              <AvatarFallback
                className={`${avatarFallbackClassName} text-xs`}
                style={avatarFallbackStyle}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className='flex flex-1 flex-col gap-0.5 overflow-hidden'>
              <p className='text-foreground truncate text-sm font-medium'>
                {displayName}
              </p>
              <div className='flex items-center gap-1.5'>
                <span className='text-muted-foreground text-xs'>
                  {roleLabel}
                </span>
                {user?.group && (
                  <>
                    <span className='text-muted-foreground text-xs'>·</span>
                    <span className='text-muted-foreground truncate text-xs'>
                      {String(user.group)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => navigate({ to: '/profile' })}>
            <User className='size-4' />
            {t('Profile')}
          </DropdownMenuItem>

          {isSecurityVisible && (
            <DropdownMenuItem onClick={() => navigate({ to: '/security' })}>
              <ShieldCheck className='size-4' />
              {t('Security & Access')}
            </DropdownMenuItem>
          )}

          {isWalletVisible && (
            <DropdownMenuItem onClick={() => navigate({ to: '/wallet' })}>
              <Wallet className='size-4' />
              {t('Wallet')}
            </DropdownMenuItem>
          )}

          {isSuperAdmin && (
            <DropdownMenuItem
              onClick={() =>
                navigate({
                  to: '/system-settings/site/$section',
                  params: { section: 'system-info' },
                })
              }
            >
              <Settings className='size-4' />
              {t('System Settings')}
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem variant='destructive' onClick={() => setOpen(true)}>
            <LogOut className='size-4' />
            {t('Sign out')}
          </DropdownMenuItem>
        </ProfileMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}

/** Positions the menu: below the avatar, or above / beside the sidebar card. */
function ProfileMenuContent(props: {
  variant: 'avatar' | 'sidebar'
  children: React.ReactNode
}) {
  if (props.variant === 'sidebar') {
    return <SidebarProfileMenuContent>{props.children}</SidebarProfileMenuContent>
  }
  return (
    <DropdownMenuContent align='end' sideOffset={8} className='w-56'>
      {props.children}
    </DropdownMenuContent>
  )
}

/**
 * Sidebar placement needs the sidebar state, so it lives in its own
 * component: the avatar variant is also rendered on public pages that have
 * no SidebarProvider.
 */
function SidebarProfileMenuContent(props: { children: React.ReactNode }) {
  const { state, isMobile } = useSidebar()
  const beside = state === 'collapsed' && !isMobile
  return (
    <DropdownMenuContent
      side={beside ? 'right' : 'top'}
      align={beside ? 'end' : 'start'}
      sideOffset={8}
      className='w-(--anchor-width) min-w-56'
    >
      {props.children}
    </DropdownMenuContent>
  )
}

function SidebarUserTrigger(props: {
  name: string
  caption: string
  fallback: string
  fallbackStyle: React.CSSProperties
}) {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              size='lg'
              tooltip={props.name}
              className='data-popup-open:bg-sidebar-accent gap-2.5'
            />
          }
        >
          <Avatar className='ring-background size-8 rounded-full ring-2'>
            <AvatarFallback
              className={`${avatarFallbackClassName} text-xs`}
              style={props.fallbackStyle}
            >
              {props.fallback}
            </AvatarFallback>
          </Avatar>
          <div className='grid min-w-0 flex-1 text-start leading-tight'>
            <span className='truncate text-sm font-semibold'>{props.name}</span>
            <span className='text-muted-foreground truncate text-xs'>
              {props.caption}
            </span>
          </div>
          <CaretUpDownIcon className='text-muted-foreground ms-auto size-4' />
        </DropdownMenuTrigger>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
