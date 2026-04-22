"use client"

import { useState, useEffect } from "react"
import { db, auth } from "@/lib/firebase"
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut, User } from "firebase/auth"
import { collection, addDoc, serverTimestamp } from "firebase/firestore"

import { uploadImage } from "@/services/upload"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, Upload, CheckCircle2, LogOut, Lock } from "lucide-react"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"

const categories = [
  { id: "pre-birthday", label: "Pre Birthday Shoots" },
  { id: "baby", label: "Baby Shoots" },
  { id: "family", label: "Family Shoots" },
  { id: "maternity", label: "Maternity Shoots" },
]

export default function AdminUploadPage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  const [file, setFile] = useState<File | null>(null)
  const [category, setCategory] = useState<string>("")
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setIsAuthChecking(false)
    })
    return () => unsubscribe()
  }, [])

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider()
    try {
      setIsLoggingIn(true)
      const result = await signInWithPopup(auth, provider)
      
      // Access Control: Only allow specific admin email
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL
      if (adminEmail && result.user.email !== adminEmail) {
        await signOut(auth)
        toast.error("Access Denied: You are not authorized")
        return
      }

      toast.success("Logged in successfully!")
    } catch (error: any) {
      console.error("Login error:", error)
      toast.error("Failed to login with Google")
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      toast.success("Logged out successfully")
    } catch (error: any) {
      toast.error("Error logging out")
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const handleUpload = async () => {
    if (!file || !category) {
      toast.error("Please select both an image and a category")
      return
    }

    try {
      setIsUploading(true)
      setProgress(10) // Initial progress

      // 1. Upload to Cloudinary via Server Action
      const formData = new FormData()
      formData.append("file", file)
      
      setProgress(30)
      const imageUrl = await uploadImage(formData) as string
      setProgress(80)

      // 2. Save to Firestore (Collection: gallery)
      await addDoc(collection(db, "gallery"), {
        imageUrl: imageUrl, // Requirements: imageUrl field
        category: category,
        alt: file.name.replace(/\.[^/.]+$/, "").split("-").join(" "),
        createdAt: serverTimestamp(),
      })

      setProgress(100)
      toast.success("Image uploaded to Cloudinary and saved to gallery!")
      setFile(null)
      setCategory("")
      
      // Clear input
      const fileInput = document.getElementById("image-upload") as HTMLInputElement
      if (fileInput) fileInput.value = ""
    } catch (error: any) {
      console.error("Error:", error)
      toast.error("Upload failed: " + error.message)
    } finally {
      setIsUploading(false)
      setTimeout(() => setProgress(0), 1000)
    }
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return (
      <main className="relative">
        <Navigation />
        <div className="min-h-screen bg-muted/30 py-24 px-4 flex items-center justify-center">
          <Card className="w-full max-w-md shadow-xl border-rainbow-peach/20 overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-primary via-rainbow-peach to-rainbow-lavender" />
            <CardHeader>
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-primary/10 rounded-full">
                  <Lock className="w-6 h-6 text-primary" />
                </div>
              </div>
              <CardTitle className="text-2xl font-serif font-bold text-center italic">Admin Login</CardTitle>
              <CardDescription className="text-center font-medium">Secure access to gallery management</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleGoogleLogin} 
                className="w-full py-6 bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 font-medium rounded-xl shadow-sm transition-all flex items-center justify-center gap-3" 
                disabled={isLoggingIn}
              >
                {isLoggingIn ? (
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                ) : (
                  <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Continue with Google
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </main>
    )
  }

  return (
    <main className="relative">
      <Navigation />
      <div className="min-h-screen bg-muted/30 py-24 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-md flex justify-end mb-4">
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-full">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
        
        <Card className="w-full max-w-md shadow-xl border-rainbow-peach/20 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-primary via-rainbow-peach to-rainbow-lavender" />
          <CardHeader className="space-y-1">
            <CardTitle className="text-3xl font-serif font-bold text-center italic">Admin Panel</CardTitle>
            <CardDescription className="text-center font-medium">
              Upload images to Cloudinary and Gallery
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="space-y-2">
              <Label htmlFor="category" className="text-sm font-medium">Select Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category" className="w-full rounded-xl border-muted focus:ring-primary">
                  <SelectValue placeholder="Choose a category..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="image-upload" className="text-sm font-medium">Select Image</Label>
              <div className="relative group">
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 transition-all border-dashed border-2 border-muted hover:border-primary py-12 h-auto rounded-2xl"
                />
                {!file && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-muted-foreground">
                    <Upload className="w-10 h-10 mb-2 opacity-50 text-rainbow-peach" />
                    <span className="text-sm font-medium">Click or drag image here</span>
                  </div>
                )}
              </div>
            </div>

            {isUploading && (
              <div className="space-y-2 font-medium">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Uploading to Cloudinary...</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-rainbow-peach transition-all duration-300" 
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <Button 
              onClick={handleUpload} 
              disabled={isUploading || !file || !category}
              className="w-full py-8 text-lg font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all group bg-gradient-to-r from-primary to-rainbow-peach text-white rounded-full overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-rainbow-peach to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="relative z-10 flex items-center justify-center">
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    {file && category ? (
                      <CheckCircle2 className="mr-2 h-6 w-6 group-hover:scale-110 transition-transform" />
                    ) : (
                      <Upload className="mr-2 h-6 w-6 group-hover:-translate-y-1 transition-transform" />
                    )}
                    Upload to Gallery
                  </>
                )}
              </span>
            </Button>

            <p className="text-center text-xs text-muted-foreground mt-4 italic font-medium">
              Images will be stored in Cloudinary and visible in the gallery instantly.
            </p>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </main>
  )
}
