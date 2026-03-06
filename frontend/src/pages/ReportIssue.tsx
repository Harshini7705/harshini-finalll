import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CategorySelector } from "@/components/issues/CategorySelector";
import { IssueMap } from "@/components/map/IssueMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MapPin,
  Camera,
  Upload,
  Navigation,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/hooks/use-i18n";
import { issuesApi } from "@/lib/api";

export default function ReportIssue() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [budget, setBudget] = useState<"low" | "medium" | "high">("medium");
  const [estimatedCost, setEstimatedCost] = useState<string>("none");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  const totalSteps = 4;

  // Search for location suggestions
  const searchLocation = async (query: string) => {
    if (query.length < 3) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
      );
      const data = await response.json();
      setLocationSuggestions(data);
      setShowSuggestions(data.length > 0);
    } catch (error) {
      console.error('Location search error:', error);
      setLocationSuggestions([]);
    }
  };

  // Handle location input change with debounce
  const handleLocationChange = (value: string) => {
    setLocation(value);

    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    // Set new timeout for search
    const timeout = setTimeout(() => {
      searchLocation(value);
    }, 300); // 300ms debounce

    setSearchTimeout(timeout);
  };

  // Handle suggestion selection (Nominatim returns lat, lon)
  const handleSuggestionSelect = (suggestion: any) => {
    setLocation(suggestion.display_name);
    if (suggestion.lat != null && suggestion.lon != null) {
      setCoordinates({ lat: parseFloat(suggestion.lat), lng: parseFloat(suggestion.lon) });
    } else {
      setCoordinates(null);
    }
    setLocationSuggestions([]);
    setShowSuggestions(false);
  };

  const handleMapClick = async (lat: number, lng: number) => {
    setCoordinates({ lat, lng });
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await response.json();
      const address = data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      setLocation(address);
      toast({
        title: "Location selected",
        description: "Click on the map again to change the location.",
      });
    } catch {
      setLocation(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const filesArray = Array.from(files).slice(0, 3 - imageFiles.length);
      setImageFiles((prev) => [...prev, ...filesArray]);

      // Create previews
      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const detectLocation = () => {
    setIsDetectingLocation(true);

    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support location detection.",
        variant: "destructive",
      });
      setIsDetectingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          // Reverse geocoding using Nominatim (OpenStreetMap)
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();

          const address = data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          setLocation(address);
          setCoordinates({ lat: latitude, lng: longitude });

          toast({
            title: "Location detected",
            description: "Your current location has been set.",
          });
        } catch (error) {
          setLocation(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
          setCoordinates({ lat: latitude, lng: longitude });
          toast({
            title: "Location detected",
            description: "Coordinates detected successfully.",
          });
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        let errorMessage = "Unable to detect location.";

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location permission denied. Please enable location access.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out.";
            break;
        }

        toast({
          title: "Location detection failed",
          description: errorMessage,
          variant: "destructive",
        });
        setIsDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handleSubmit = async () => {
    if (!category) return;

    setIsSubmitting(true);
    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('budget', budget);
      if (estimatedCost && estimatedCost !== "none") formData.append('estimatedCost', estimatedCost);
      formData.append('location[address]', location);
      if (coordinates) {
        formData.append('location[coordinates][lat]', String(coordinates.lat));
        formData.append('location[coordinates][lng]', String(coordinates.lng));
      }

      // Add image files
      imageFiles.forEach((file) => {
        formData.append('images', file);
      });

      const createdIssue = await issuesApi.create(formData);
      const issueId = createdIssue?._id ?? (createdIssue as any)?.issue?._id;
      if (!issueId) {
        toast({
          title: "Submission succeeded",
          description: "Issue was created but could not redirect. Please check your issues list.",
          variant: "destructive",
        });
        navigate("/issues");
        return;
      }

      toast({
        title: "Issue reported successfully!",
        description: `Your Issue ID is ${createdIssue?.issueId ?? "—"}. Use this to track your issue.`,
        duration: 8000,
      });

      navigate(`/issues/${issueId}`);
    } catch (error: any) {
      toast({
        title: "Failed to submit issue",
        description: error.message || "Please try again later",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return category !== null;
      case 2:
        return title.length >= 10 && description.length >= 20;
      case 3:
        return imageFiles.length > 0 && location.length > 0;
      default:
        return true;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">
              Step {step} of {totalSteps}
            </span>
            <span className="text-sm text-muted-foreground">
              {step === 1 ? t("report.steps.1") : step === 2 ? t("report.steps.2") : step === 3 ? t("report.steps.3") : t("report.steps.4")}
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Step 1: Category Selection - visibility toggle avoids unmount/Google Translate conflict */}
        <div style={{ display: step === 1 ? "block" : "none" }} className="animate-fade-in">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              What type of issue are you reporting?
            </h1>
            <p className="text-muted-foreground mb-8">
              Select the category that best describes your civic issue
            </p>
            <CategorySelector selected={category} onSelect={setCategory} />
          </div>

        {/* Step 2: Description */}
        <div style={{ display: step === 2 ? "block" : "none" }} className="animate-fade-in space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Describe the issue
              </h1>
              <p className="text-muted-foreground">
                Provide a clear title and detailed description
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Issue Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Large pothole causing traffic issues"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {title.length}/100 characters (min 10)
                </p>
              </div>

              <div>
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the issue in detail. Include any relevant information that would help authorities understand and address the problem..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {description.length}/500 characters (min 20)
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Priority</Label>
                  <Select value={priority} onValueChange={(v: "low" | "medium" | "high") => setPriority(v)}>
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">How urgent is this issue?</p>
                </div>
                <div>
                  <Label>Estimated impact</Label>
                  <Select value={budget} onValueChange={(v: "low" | "medium" | "high") => setBudget(v)}>
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">System routes based on this</p>
                </div>
                <div className="md:col-span-2">
                  <Label>Estimated cost (optional)</Label>
                  <Select value={estimatedCost} onValueChange={setEstimatedCost}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Not specified" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not specified</SelectItem>
                      <SelectItem value="4000">Under 5,000</SelectItem>
                      <SelectItem value="10000">5,000 – 10,000</SelectItem>
                      <SelectItem value="30000">10,000 – 50,000</SelectItem>
                      <SelectItem value="100000">Over 50,000</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    For infrastructure issues, high estimated cost may require admin approval
                  </p>
                </div>
              </div>
            </div>
          </div>

        {/* Step 3: Location & Photos */}
        <div style={{ display: step === 3 ? "block" : "none" }} className="animate-fade-in space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Add location and photos
              </h1>
              <p className="text-muted-foreground">
                Help authorities locate and verify the issue
              </p>
            </div>

            {/* Location */}
            <div className="space-y-3">
              <Label>Location *</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground z-10" />
                  <Input
                    placeholder="Start typing address..."
                    value={location}
                    onChange={(e) => handleLocationChange(e.target.value)}
                    onFocus={() => location.length >= 3 && locationSuggestions.length > 0 && setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    className="pl-10"
                  />
                  {/* Autocomplete Suggestions - visibility avoids unmount/Google Translate conflict */}
                  <div
                    style={{ display: showSuggestions && locationSuggestions.length > 0 ? "block" : "none" }}
                    className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto"
                  >
                    {locationSuggestions.map((suggestion, index) => (
                        <div
                          key={suggestion.place_id ?? index}
                          className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                          onMouseDown={() => handleSuggestionSelect(suggestion)}
                        >
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">
                                {suggestion.display_name.split(',')[0]}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {suggestion.display_name}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={detectLocation}
                  disabled={isDetectingLocation}
                  title="Use your device's GPS to automatically fill in your current location address"
                  translate="no"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className={isDetectingLocation ? "animate-spin inline" : "hidden"} aria-hidden={!isDetectingLocation}>
                      ⟳
                    </span>
                    <span className={!isDetectingLocation ? "inline" : "hidden"} aria-hidden={isDetectingLocation}>
                      <Navigation className="w-4 h-4" />
                    </span>
                    Live Location Retrieve
                  </span>
                </Button>
              </div>

              {/* Interactive map: lazy-render only when step 3 visible so Leaflet gets correct dimensions and loads tiles properly */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Enter address above, use Live Location Retrieve, or click directly on the map to set the precise location
                </p>
                {step === 3 && (
                  <IssueMap
                    className="h-64 rounded-xl"
                    markers={coordinates ? [{ id: "current", lat: coordinates.lat, lng: coordinates.lng, status: "reported", title: "Issue location" }] : []}
                    center={coordinates ? [coordinates.lat, coordinates.lng] : [17.385, 78.4867]}
                    zoom={coordinates ? 15 : 10}
                    clickable={true}
                    onMapClick={handleMapClick}
                  />
                )}
              </div>
            </div>

            {/* Photos */}
            <div className="space-y-3">
              <Label>Photos * (at least 1, max 3)</Label>
              <div className="grid grid-cols-3 gap-4">
                {imagePreviews.map((preview, index) => (
                  <div
                    key={index}
                    className="aspect-square rounded-xl overflow-hidden border border-border relative group"
                  >
                    <img src={preview} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      onClick={() => {
                        setImageFiles(imageFiles.filter((_, i) => i !== index));
                        setImagePreviews(imagePreviews.filter((_, i) => i !== index));
                      }}
                      className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {imageFiles.length < 3 && (
                  <label className="aspect-square rounded-xl border-2 border-dashed border-border bg-secondary/50 flex flex-col items-center justify-center cursor-pointer hover:bg-secondary transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      multiple
                    />
                    <Camera className="w-8 h-8 text-muted-foreground mb-2" />
                    <span className="text-sm text-muted-foreground">Add Photo</span>
                  </label>
                )}
              </div>
            </div>
          </div>

        {/* Step 4: Review */}
        <div style={{ display: step === 4 ? "block" : "none" }} className="animate-fade-in space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Review your report
              </h1>
              <p className="text-muted-foreground">
                Please verify all information before submitting
              </p>
            </div>

            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <p className="font-medium text-foreground capitalize">{category}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  Edit
                </Button>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">Title</p>
                <p className="font-medium text-foreground">{title}</p>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="text-foreground">{description}</p>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-medium text-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  {location}
                </p>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">Priority & Impact</p>
                <p className="font-medium text-foreground capitalize">
                  {priority} priority · {budget} impact
                  {estimatedCost && estimatedCost !== "none" && (
                    <span>
                      {" "}
                      · Est. cost{" "}
                      {{
                        "4000": "under 5,000",
                        "10000": "5,000–10,000",
                        "30000": "10,000–50,000",
                        "100000": "over 50,000",
                      }[estimatedCost] || estimatedCost}
                    </span>
                  )}
                </p>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-2">Photos</p>
                <div className="flex gap-2">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="w-20 h-20 rounded-lg overflow-hidden border border-border">
                      <img src={preview} alt={`Photo ${index + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-foreground">What happens next?</p>
                <p className="text-muted-foreground mt-1">
                  Your issue will be reviewed by authorities within 24 hours. You'll receive
                  notifications as the status changes.
                </p>
              </div>
            </div>
          </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8 pt-6 border-t border-border">
          <Button
            variant="outline"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          <Button
            style={{ display: step < totalSteps ? "inline-flex" : "none" }}
            onClick={() => setStep((s) => s + 1)}
            disabled={!canProceed()}
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            style={{ display: step >= totalSteps ? "inline-flex" : "none" }}
            variant="accent"
            onClick={handleSubmit}
            disabled={isSubmitting}
            translate="no"
          >
            <span className="inline-flex items-center gap-2">
              <span className={isSubmitting ? "animate-spin inline" : "hidden"} aria-hidden={!isSubmitting}>
                ⟳
              </span>
              <span className={!isSubmitting ? "inline" : "hidden"} aria-hidden={isSubmitting}>
                <CheckCircle className="w-4 h-4" />
              </span>
              {isSubmitting ? "Submitting..." : "Submit Report"}
            </span>
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
