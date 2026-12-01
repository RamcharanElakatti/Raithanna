import { BriefcaseBusiness, MapPin, Sprout } from 'lucide-react'

const roleOptions = [
  {
    role: 'Farmer',
    description: 'Farmers & cultivators',
    icon: Sprout,
  },
  {
    role: 'Vendor',
    label: 'Service Provider / Vendor',
    description: 'Agricultural services',
    icon: BriefcaseBusiness,
  },
  {
    role: 'Agent',
    description: 'Field coordination',
    icon: MapPin,
  },
]

function RoleChoiceCards({ selectedRole, onRoleChange, prompt }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-gray-800">{prompt}</legend>
      <div className="grid grid-cols-3 gap-2">
        {roleOptions.map(({ role, label = role, description, icon: Icon }) => (
          <button
            aria-pressed={selectedRole === role}
            className={`flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-3 text-center transition ${
              selectedRole === role
                ? 'border-green-700 bg-green-50 text-green-800'
                : 'border-gray-200 text-gray-700 hover:border-green-300 hover:bg-green-50/50'
            }`}
            key={role}
            onClick={() => onRoleChange(role)}
            type="button"
          >
            <Icon className="h-5 w-5" />
            <span className="text-sm font-semibold">{label}</span>
            <span className="text-xs text-gray-500">{description}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default RoleChoiceCards
