"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTheme } from "@/hooks/use-theme"

const colorPresets = [
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#10b981" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Pink", value: "#ec4899" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Yellow", value: "#eab308" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Emerald", value: "#059669" },
  { name: "Rose", value: "#f43f5e" },
]

const fontOptions = [
  { name: "Inter", value: "Inter" },
  { name: "Roboto", value: "Roboto" },
  { name: "Open Sans", value: "Open Sans" },
  { name: "Lato", value: "Lato" },
  { name: "Poppins", value: "Poppins" },
  { name: "Montserrat", value: "Montserrat" },
  { name: "Playfair Display", value: "Playfair Display" },
  { name: "Source Sans Pro", value: "Source Sans Pro" },
]

export function ThemeSettings() {
  const { theme, updateTheme } = useTheme()
  const [primaryColor, setPrimaryColor] = useState("#3b82f6")
  const [accentColor, setAccentColor] = useState("#10b981")
  const [fontFamily, setFontFamily] = useState("Inter")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (theme) {
      setPrimaryColor(theme.primary_color)
      setAccentColor(theme.accent_color)
      setFontFamily(theme.font_family)
    }
  }, [theme])

  const handleSave = async () => {
    setLoading(true)
    setSuccess(false)

    try {
      await updateTheme({
        primary_color: primaryColor,
        accent_color: accentColor,
        font_family: fontFamily,
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (error) {
      console.error("Error updating theme:", error)
    } finally {
      setLoading(false)
    }
  }

  const ColorPicker = ({
    value,
    onChange,
    label,
  }: { value: string; onChange: (value: string) => void; label: string }) => {
    const [isOpen, setIsOpen] = useState(false)
    const [inputValue, setInputValue] = useState(value)

    useEffect(() => {
      setInputValue(value)
    }, [value])

    const handleInputChange = (newValue: string) => {
      setInputValue(newValue)
      // Validate hex color format
      if (/^#[0-9A-F]{6}$/i.test(newValue)) {
        onChange(newValue)
      }
    }

    const handleInputBlur = () => {
      // If invalid hex, revert to current value
      if (!/^#[0-9A-F]{6}$/i.test(inputValue)) {
        setInputValue(value)
      }
    }

    return (
      <div className="space-y-3">
        <Label className="text-sm font-medium">{label}</Label>

        {/* Color preview and input */}
        <div className="flex items-center gap-3">
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="w-12 h-12 rounded-lg border-2 border-gray-300 shadow-sm hover:border-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                style={{ backgroundColor: value }}
                title="Click to open color picker"
              />
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" align="start">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">Color Wheel</Label>
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full h-32 rounded-lg border border-gray-300 cursor-pointer"
                    title="Select color from wheel"
                  />
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block">Preset Colors</Label>
                  <div className="grid grid-cols-6 gap-2">
                    {colorPresets.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => {
                          onChange(color.value)
                          setIsOpen(false)
                        }}
                        className={`w-8 h-8 rounded-md border-2 transition-all hover:scale-110 ${
                          value === color.value ? "border-gray-900 ring-2 ring-gray-300" : "border-gray-300"
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block">Custom Hex</Label>
                  <Input
                    type="text"
                    value={inputValue}
                    onChange={(e) => handleInputChange(e.target.value.toUpperCase())}
                    onBlur={handleInputBlur}
                    placeholder="#3B82F6"
                    className="font-mono"
                    maxLength={7}
                  />
                  <p className="text-xs text-gray-500 mt-1">Enter a hex color code (e.g., #3B82F6)</p>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="flex-1">
            <Input
              type="text"
              value={inputValue}
              onChange={(e) => handleInputChange(e.target.value.toUpperCase())}
              onBlur={handleInputBlur}
              placeholder="#3B82F6"
              className="font-mono"
              maxLength={7}
            />
          </div>
        </div>

        {/* Quick preset buttons */}
        <div className="flex gap-1 flex-wrap">
          {colorPresets.slice(0, 8).map((color) => (
            <button
              key={color.value}
              type="button"
              onClick={() => onChange(color.value)}
              className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-110 ${
                value === color.value ? "border-gray-900 ring-1 ring-gray-400" : "border-gray-300"
              }`}
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Theme Settings</CardTitle>
          <CardDescription>Customize the appearance of your portfolio website with any color you like</CardDescription>
        </CardHeader>

        <CardContent className="space-y-8">
          <ColorPicker value={primaryColor} onChange={setPrimaryColor} label="Primary Color" />

          <ColorPicker value={accentColor} onChange={setAccentColor} label="Accent Color" />

          <div className="space-y-3">
            <Label className="text-sm font-medium">Font Family</Label>
            <Select value={fontFamily} onValueChange={setFontFamily}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fontOptions.map((font) => (
                  <SelectItem key={font.value} value={font.value}>
                    <span style={{ fontFamily: font.value }}>{font.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="pt-6 border-t">
            <h3 className="text-lg font-semibold mb-4">Live Preview</h3>
            <div
              className="p-6 rounded-xl border-2 transition-all duration-300"
              style={{
                backgroundColor: primaryColor + "08",
                borderColor: primaryColor + "20",
                fontFamily: fontFamily,
              }}
            >
              <h4 className="text-2xl font-bold mb-3 transition-colors duration-300" style={{ color: primaryColor }}>
                Sample Heading
              </h4>
              <p className="text-gray-700 mb-4 leading-relaxed">
                This is how your content will look with the selected theme settings. The primary color is used for
                headings and important elements.
              </p>
              <div className="flex gap-3">
                <button
                  className="px-6 py-2 rounded-lg text-white font-medium transition-all duration-300 hover:opacity-90"
                  style={{ backgroundColor: primaryColor }}
                >
                  Primary Button
                </button>
                <button
                  className="px-6 py-2 rounded-lg text-white font-medium transition-all duration-300 hover:opacity-90"
                  style={{ backgroundColor: accentColor }}
                >
                  Accent Button
                </button>
              </div>
              <div className="mt-4 p-3 rounded-lg" style={{ backgroundColor: accentColor + "15" }}>
                <p className="text-sm" style={{ color: accentColor }}>
                  The accent color is used for highlights and secondary elements.
                </p>
              </div>
            </div>
          </div>

          {success && (
            <Alert className="border-green-200 bg-green-50">
              <AlertDescription className="text-green-800">
                🎉 Theme settings updated successfully! Your changes are now live on your website.
              </AlertDescription>
            </Alert>
          )}

          <Button onClick={handleSave} disabled={loading} className="w-full" size="lg">
            {loading ? "Saving Changes..." : "Save Theme Settings"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
